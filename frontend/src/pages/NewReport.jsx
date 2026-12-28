import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  FiUpload,
  FiMapPin,
  FiCrosshair,
  FiImage,
  FiX,
  FiCpu,
} from 'react-icons/fi';
import AppLayout from '../components/AppLayout';
import MapView from '../components/MapView';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../utils/api';
import { geocodeAddress, reverseGeocode } from '../utils/geocode';
import { validateReport, validateImages } from '../utils/validation';
import { simulateAiProgress, localMockAi } from '../utils/mockAI';
import { saveDemoReport, pushDemoNotification, getDemoTeams } from '../utils/offlineStore';
import './NewReport.css';

function NewReport() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiStep, setAiStep] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const [reportId, setReportId] = useState(null);

  const [dragOver, setDragOver] = useState(false);

  const handleImageSelect = (files) => {
    const err = validateImages(Array.from(files || []));
    if (err) {
      toast.error(err);
      return;
    }
    const fileArray = Array.from(files).slice(0, 5 - images.length);
    if (fileArray.length === 0) return;

    const newImages = [...images, ...fileArray].slice(0, 5);
    setImages(newImages);
    // Revoke old object URLs to avoid leaks
    previews.forEach((u) => { try { URL.revokeObjectURL(u); } catch { /* noop */ } });
    setPreviews(newImages.map((file) => URL.createObjectURL(file)));
  };

  const removeImage = (index) => {
    try { URL.revokeObjectURL(previews[index]); } catch { /* noop */ }
    const newImages = images.filter((_, i) => i !== index);
    setImages(newImages);
    setPreviews(newImages.map((file) => URL.createObjectURL(file)));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleImageSelect(e.dataTransfer.files);
  };

  // Address -> auto lat/lng (offline, no internet needed)
  const handleAddressChange = (value) => {
    setAddress(value);
    if ((!latitude || !longitude) && value.trim().length >= 3) {
      const geo = geocodeAddress(value);
      if (geo) {
        setLatitude(String(geo.lat));
        setLongitude(String(geo.lng));
      }
    }
  };

  const handleMapClick = ({ lat, lng }) => {
    setLatitude(String(lat));
    setLongitude(String(lng));
    if (!address) setAddress(reverseGeocode(lat, lng));
    toast.success('Pin placed on map');
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    toast.info('Getting your location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLatitude(String(lat));
        setLongitude(String(lng));
        if (!address) setAddress(reverseGeocode(lat, lng));
        toast.success('Location captured!');
      },
      () => toast.error('Unable to get your location — click the map or type an address instead')
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Layer-1 validation + auto-geocode last chance
    let lat = latitude;
    let lng = longitude;
    if ((!lat || !lng) && address.trim().length >= 3) {
      const geo = geocodeAddress(address);
      if (geo) {
        lat = String(geo.lat);
        lng = String(geo.lng);
        setLatitude(lat);
        setLongitude(lng);
      }
    }
    const err = validateReport({ title, description, latitude: lat, longitude: lng, address });
    if (err) {
      toast.error(err);
      return;
    }
    const imgErr = validateImages(images);
    if (imgErr) {
      toast.error(imgErr);
      return;
    }

    setLoading(true);
    setAiResult(null);
    setAiStep('Starting…');
    const stopSim = simulateAiProgress((step) => setAiStep(step));

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('latitude', lat);
    formData.append('longitude', lng);
    formData.append('address', address);
    images.forEach((img) => formData.append('images', img));

    try {
      const { data } = await api.post('/reports', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const result = data.aiResult || data.report?.aiResult;
      setAiResult(result);
      setReportId(data.report?._id || data.report?.id || data._id || data.id);
      toast.success('Report submitted! AI analysis complete. Mediator desk updated.');
    } catch (err) {
      if (!err?.response) {
        // OFFLINE demo path — everything still "works": local AI + local report + local SMS
        const mock = localMockAi(title, description);
        const demoReport = {
          _id: `demo-${Date.now()}`,
          title: title.trim(),
          description: description.trim(),
          location: { address, coordinates: { lat: Number(lat), lng: Number(lng) } },
          status: mock.isDisaster ? 'verified' : 'pending',
          priority: mock.severity,
          aiResult: mock,
          createdAt: new Date().toISOString(),
          images: previews,
          offline: true,
        };
        saveDemoReport(demoReport);
        const teams = getDemoTeams();
        pushDemoNotification({
          title: 'Report Received (offline demo)',
          message: `Your report "${title}" was analyzed offline: ${mock.disasterType} (${mock.severity}). Team "${teams[0].teamName}" (${teams[0].contactNumber}) will be notified.`,
          type: 'success',
          teamName: teams[0].teamName,
          teamContact: teams[0].contactNumber,
          teamMembers: teams[0].members,
          channel: 'both',
        });
        setAiResult(mock);
        setReportId(demoReport._id);
        toast.success('Offline demo: report saved locally, AI simulated, SMS queued.');
      } else {
        toast.error(err.response?.data?.message || 'Failed to submit report');
      }
    } finally {
      stopSim();
      setAiStep('');
      setLoading(false);
    }
  };

  const mapCenter = latitude && longitude
    ? [parseFloat(latitude), parseFloat(longitude)]
    : [20.5937, 78.9629];

  return (
    <AppLayout>
      <div className="page-header">
        <h1>Report Emergency</h1>
        <p>Type an address and lat/lng auto-fill offline — or click the map, or use your current location</p>
      </div>

      {loading && (
        <div className="ai-loading-overlay">
          <LoadingSpinner message="AI is analyzing your report..." />
          <p className="ai-loading-text">
            <FiCpu /> {aiStep || 'Running disaster classification and severity assessment...'}
          </p>
        </div>
      )}

      {aiResult && (
        <div className="ai-result-card card">
          <h2><FiCpu /> AI Analysis Results (simulated, no key needed)</h2>
          <div className="ai-result-grid">
            <div className="ai-result-item">
              <span className="ai-label">Disaster Type</span>
              <span className="ai-value">{aiResult.disasterType || 'Analyzing...'}</span>
            </div>
            <div className="ai-result-item">
              <span className="ai-label">Severity</span>
              <span className={`ai-value severity-${aiResult.severity}`}>
                {aiResult.severity || 'N/A'}
              </span>
            </div>
            <div className="ai-result-item">
              <span className="ai-label">Confidence</span>
                <div className="confidence-bar">
                <div
                  className="confidence-fill"
                  style={{ width: `${aiResult.confidence || 0}%` }}
                />
              </div>
              <span>{Math.round(aiResult.confidence || 0)}%</span>
            </div>
          </div>
          {aiResult.recommendations && (
            <ul className="ai-recommendations">
              {aiResult.recommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          )}
          <div className="ai-result-actions">
            <button
              className="btn btn-primary"
              onClick={() => (reportId && !String(reportId).startsWith('demo-') ? navigate(`/report/${reportId}`) : navigate('/dashboard'))}
            >
              View Report / Dashboard
            </button>
            <button
              className="btn btn-outline"
              onClick={() => { setAiResult(null); setReportId(null); setTitle(''); setDescription(''); }}
            >
              Report Another
            </button>
          </div>
          <p className="field-hint">Mediator desk now shows green ticks for Reported + AI Verified. Assign a crew to light up the rest — you’ll get an SMS-style notification.</p>
        </div>
      )}

      {!aiResult && (
        <form onSubmit={handleSubmit} className="new-report-form">
          <div className="report-form-grid">
            <div className="report-form-main">
              <div className="card">
                <div className="form-group">
                  <label htmlFor="title">Emergency Title * (min 5 chars)</label>
                  <input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Building collapse in downtown area"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="description">Description * (min 20 chars — what/where/who)</label>
                  <textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the emergency situation in detail..."
                    rows={5}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Photos (max 5, ≤5MB each)</label>
                  <div
                    className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                  >
                    <FiUpload className="drop-icon" />
                    <p>Drag &amp; drop images here or</p>
                    <label className="btn btn-outline btn-sm">
                      Browse Files
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        hidden
                        onChange={(e) => handleImageSelect(e.target.files)}
                      />
                    </label>
                  </div>

                  {previews.length > 0 && (
                    <div className="image-previews">
                      {previews.map((preview, index) => (
                        <div key={index} className="preview-item">
                          <img src={preview} alt={`Preview ${index + 1}`} />
                          <button type="button" className="remove-image" onClick={() => removeImage(index)}>
                            <FiX />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="report-form-side">
              <div className="card">
                <h3><FiMapPin /> Location</h3>
                <div className="form-group">
                  <label htmlFor="address">Address (auto-fills lat/lng offline)</label>
                  <input
                    id="address"
                    value={address}
                    onChange={(e) => handleAddressChange(e.target.value)}
                    placeholder="e.g. Anna Nagar, Chennai"
                  />
                </div>
                <button type="button" className="btn btn-secondary location-btn" onClick={useMyLocation}>
                  <FiCrosshair /> Use My Current Location
                </button>

                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="latitude">Latitude</label>
                    <input
                      id="latitude"
                      type="number"
                      step="any"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      placeholder="auto"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="longitude">Longitude</label>
                    <input
                      id="longitude"
                      type="number"
                      step="any"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      placeholder="auto"
                    />
                  </div>
                </div>

                <MapView
                  center={mapCenter}
                  zoom={latitude ? 14 : 5}
                  height="220px"
                  onMapClick={handleMapClick}
                  markers={latitude && longitude && !Number.isNaN(parseFloat(latitude)) ? [{
                    lat: parseFloat(latitude),
                    lng: parseFloat(longitude),
                    type: 'report',
                    popup: title || 'Report Location',
                  }] : []}
                />
              </div>

              <button type="submit" className="btn btn-primary submit-report-btn" disabled={loading}>
                <FiImage /> {loading ? 'Analyzing…' : 'Submit Report'}
              </button>
            </div>
          </div>
        </form>
      )}
    </AppLayout>
  );
}

export default NewReport;
