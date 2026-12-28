const PDFDocument = require('pdfkit');

const generateReportPDF = (reportData) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(22).fillColor('#c0392b').text('Emergency Disaster Report', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor('#666').text('AI Powered Decentralized Disaster Response Network', { align: 'center' });
      doc.moveDown(1);
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke('#ccc');
      doc.moveDown(1);

      // Report Details
      doc.fontSize(14).fillColor('#2c3e50').text('Report Details', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(11).fillColor('#333');

      const addField = (label, value) => {
        doc.font('Helvetica-Bold').text(`${label}: `, { continued: true });
        doc.font('Helvetica').text(value || 'N/A');
      };

      addField('Report ID', reportData._id?.toString());
      addField('Title', reportData.title);
      addField('Status', reportData.status);
      addField('Priority', reportData.priority);
      addField('Date', reportData.createdAt ? new Date(reportData.createdAt).toLocaleString() : 'N/A');
      doc.moveDown(0.5);

      doc.font('Helvetica-Bold').text('Description:');
      doc.font('Helvetica').text(reportData.description || 'N/A');
      doc.moveDown(0.5);

      // Location
      doc.fontSize(14).fillColor('#2c3e50').text('Location', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(11).fillColor('#333');
      if (reportData.location) {
        addField('Address', reportData.location.address);
        if (reportData.location.coordinates) {
          addField('Coordinates', `${reportData.location.coordinates.lat}, ${reportData.location.coordinates.lng}`);
        }
      } else {
        doc.text('Location not specified');
      }
      doc.moveDown(0.5);

      // AI Analysis
      if (reportData.aiResult) {
        doc.fontSize(14).fillColor('#2c3e50').text('AI Analysis Results', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(11).fillColor('#333');
        addField('Disaster Type', reportData.aiResult.disasterType);
        addField('Severity', reportData.aiResult.severity);
        addField('Confidence', `${reportData.aiResult.confidence}%`);
        addField('Is Disaster', reportData.aiResult.isDisaster ? 'Yes' : 'No');
        doc.font('Helvetica-Bold').text('AI Description:');
        doc.font('Helvetica').text(reportData.aiResult.description || 'N/A');
        if (reportData.aiResult.recommendations?.length) {
          doc.moveDown(0.3);
          doc.font('Helvetica-Bold').text('Recommendations:');
          reportData.aiResult.recommendations.forEach((rec, i) => {
            doc.font('Helvetica').text(`${i + 1}. ${rec}`);
          });
        }
        doc.moveDown(0.5);
      }

      // Rescue Team
      if (reportData.assignment?.teamId) {
        doc.fontSize(14).fillColor('#2c3e50').text('Rescue Team Details', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(11).fillColor('#333');
        const team = reportData.assignment.teamId;
        addField('Team Name', team.teamName);
        addField('Specialization', team.specialization);
        addField('Contact', team.contactNumber);
        addField('Status', reportData.assignment.status);
        doc.moveDown(0.5);
      }

      // Blockchain
      if (reportData.blockchainRecord) {
        doc.fontSize(14).fillColor('#2c3e50').text('Blockchain Verification', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(11).fillColor('#333');
        addField('Block Index', reportData.blockchainRecord.index);
        addField('Hash', reportData.blockchainRecord.hash);
        addField('Timestamp', new Date(reportData.blockchainRecord.timestamp).toLocaleString());
        doc.moveDown(0.5);
      }

      // Footer
      doc.moveTo(50, doc.page.height - 80).lineTo(550, doc.page.height - 80).stroke('#ccc');
      doc.fontSize(9).fillColor('#999').text(
        `Generated on ${new Date().toLocaleString()} | Disaster Response Network`,
        50,
        doc.page.height - 65,
        { align: 'center' }
      );

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = { generateReportPDF };
