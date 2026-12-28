const RescueTeam = require('../models/RescueTeam');
const Assignment = require('../models/Assignment');
const EmergencyReport = require('../models/EmergencyReport');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendSmsSimulation } = require('../utils/smsSimulator');

const getTeams = async (req, res) => {
  try {
    const teams = await RescueTeam.find().sort({ createdAt: -1 });
    res.json({ success: true, count: teams.length, teams });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getTeamById = async (req, res) => {
  try {
    const team = await RescueTeam.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    const assignments = await Assignment.find({ teamId: team._id })
      .populate('reportId', 'title status priority');

    res.json({ success: true, team, assignments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createTeam = async (req, res) => {
  try {
    const { teamName, specialization, members, contactNumber, location } = req.body;

    if (!teamName) {
      return res.status(400).json({ success: false, message: 'Team name is required' });
    }

    let finalLocation = location;
    // Offline auto-geocode for teams too: address -> lat/lng when missing.
    if (location?.address && (!Number.isFinite(Number(location.lat)) || !Number.isFinite(Number(location.lng)))) {
      try {
        const { geocodeAddress } = require('../utils/geocode');
        const geo = geocodeAddress(location.address);
        if (geo) finalLocation = { ...location, lat: geo.lat, lng: geo.lng };
      } catch (_) { /* keep as-is */ }
    }

    const team = await RescueTeam.create({
      teamName,
      specialization,
      members,
      contactNumber,
      location: finalLocation,
    });

    res.status(201).json({ success: true, message: 'Rescue team created', team });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateTeam = async (req, res) => {
  try {
    const team = await RescueTeam.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    const { teamName, specialization, members, contactNumber, location, status } = req.body;

    if (teamName) team.teamName = teamName;
    if (specialization) team.specialization = specialization;
    if (members) team.members = members;
    if (contactNumber) team.contactNumber = contactNumber;
    if (location) team.location = location;
    if (status) team.status = status;

    await team.save();

    res.json({ success: true, message: 'Team updated', team });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteTeam = async (req, res) => {
  try {
    const team = await RescueTeam.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    await team.deleteOne();
    res.json({ success: true, message: 'Team deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const assignTeam = async (req, res) => {
  try {
    const { reportId, teamId, notes } = req.body;

    if (!reportId || !teamId) {
      return res.status(400).json({ success: false, message: 'Report ID and Team ID are required' });
    }

    const report = await EmergencyReport.findById(reportId);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    const team = await RescueTeam.findById(teamId);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    const assignment = await Assignment.create({
      reportId,
      teamId,
      notes,
    });

    report.status = 'assigned';
    report.updatedAt = new Date();
    await report.save();

    team.status = 'busy';
    await team.save();

    const populatedAssignment = await Assignment.findById(assignment._id)
      .populate('reportId', 'title status priority')
      .populate('teamId', 'teamName specialization contactNumber members');

    // Notify the citizen with full rescue-member details + SIMULATED SMS to their mobile.
    const memberList = Array.isArray(team.members) ? team.members.filter(Boolean) : [];
    const memberText = memberList.length ? `Crew: ${memberList.slice(0, 4).join(', ')}` : 'Crew details shared shortly';
    const smsMsg = `DisasterNet: Rescue team "${team.teamName}" (${team.specialization || 'general'}) assigned to your report "${report.title}". Contact: ${team.contactNumber || 'N/A'}. ${memberText}. Track live in app.`;
    let smsSid = '';
    let ownerPhone = '';
    try {
      const owner = await User.findById(report.userId);
      ownerPhone = owner?.phone || '';
      const sms = sendSmsSimulation({ to: ownerPhone, message: smsMsg });
      smsSid = sms.sid;
    } catch (e) {
      console.warn('Assignment SMS sim failed:', e.message);
    }

    const reportOwnerNotification = await Notification.create({
      userId: report.userId,
      title: 'Rescue Team Assigned — Help is on the way',
      message: `${smsMsg}`,
      type: 'success',
      channel: 'both',
      phone: ownerPhone,
      smsSid,
      relatedReport: report._id,
      teamName: team.teamName,
      teamContact: team.contactNumber || '',
      teamMembers: memberList,
    });

    const rescueUsers = await User.find({ role: 'rescue' });
    for (const rescueUser of rescueUsers) {
      await Notification.create({
        userId: rescueUser._id,
        title: 'New Assignment',
        message: `Team "${team.teamName}" assigned to report "${report.title}"`,
        type: 'info',
      });
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('team-assigned', populatedAssignment);
      io.emit('report-updated', report);
      io.emit('notification', reportOwnerNotification);
    }

    res.status(201).json({
      success: true,
      message: 'Team assigned successfully',
      assignment: populatedAssignment,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getAssignments = async (req, res) => {
  try {
    let filter = {};

    if (req.user.role === 'rescue') {
      const teams = await RescueTeam.find();
      const teamIds = teams.map((t) => t._id);
      filter.teamId = { $in: teamIds };
    }

    const assignments = await Assignment.find(filter)
      .populate('reportId', 'title status priority location')
      .populate('teamId', 'teamName specialization contactNumber status')
      .sort({ assignedAt: -1 });

    res.json({ success: true, count: assignments.length, assignments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateAssignment = async (req, res) => {
  try {
    const { status, notes } = req.body;

    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    if (status) assignment.status = status;
    if (notes) assignment.notes = notes;

    if (status === 'completed') {
      assignment.completedAt = new Date();

      const report = await EmergencyReport.findById(assignment.reportId);
      if (report) {
        report.status = 'resolved';
        report.updatedAt = new Date();
        await report.save();
      }

      const team = await RescueTeam.findById(assignment.teamId);
      if (team) {
        team.status = 'available';
        await team.save();
      }

      if (report) {
        let smsSidDone = '';
        let ownerPhoneDone = '';
        try {
          const owner = await User.findById(report.userId);
          ownerPhoneDone = owner?.phone || '';
          const doneMsg = `DisasterNet: Your report "${report.title}" is RESOLVED. Team "${team?.teamName || 'rescue'}" completed the operation. Thank you for reporting.`;
          smsSidDone = sendSmsSimulation({ to: ownerPhoneDone, message: doneMsg }).sid;
        } catch (e) {
          console.warn('Resolve SMS sim failed:', e.message);
        }
        const notification = await Notification.create({
          userId: report.userId,
          title: 'Rescue Completed — Report Resolved',
          message: `Your report "${report.title}" has been resolved by team "${team?.teamName || 'rescue'}" (${team?.contactNumber || 'contact in app'}).`,
          type: 'success',
          channel: 'both',
          phone: ownerPhoneDone,
          smsSid: smsSidDone,
          relatedReport: report._id,
          teamName: team?.teamName || '',
          teamContact: team?.contactNumber || '',
          teamMembers: Array.isArray(team?.members) ? team.members : [],
        });

        const io = req.app.get('io');
        if (io) {
          io.emit('report-updated', report);
          io.emit('notification', notification);
        }
      }
    } else if (status === 'in_progress') {
      const report = await EmergencyReport.findById(assignment.reportId);
      if (report) {
        report.status = 'in_progress';
        report.updatedAt = new Date();
        await report.save();

        const io = req.app.get('io');
        if (io) {
          io.emit('report-updated', report);
        }
      }
    }

    await assignment.save();

    const populatedAssignment = await Assignment.findById(assignment._id)
      .populate('reportId', 'title status priority')
      .populate('teamId', 'teamName specialization contactNumber');

    res.json({ success: true, message: 'Assignment updated', assignment: populatedAssignment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getTeams,
  getTeamById,
  createTeam,
  updateTeam,
  deleteTeam,
  assignTeam,
  getAssignments,
  updateAssignment,
};
