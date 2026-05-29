import crypto from 'crypto';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import Otp from '../../model/otpModel.js';
import PublicLead from '../../model/publicLeadModel.js';

// Initialize SNS client
const snsClient = new SNSClient({
  region: process.env.AWS_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

// Generate 6-digit OTP
const generateOTP = () => {
  return crypto.randomInt(100000, 999999).toString();
};

// Send OTP via SMS
export const sendOTP = async (req, res) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required',
      });
    }

    // Validate phone number format
    if (!/^\d{10}$/.test(phoneNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number',
      });
    }

    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

    // Check if OTP record already exists
    const existingOtp = await Otp.findOne({ phoneNumber });

    if (existingOtp) {
      existingOtp.otp = otp;
      existingOtp.expiresAt = expiresAt;
      existingOtp.attempts = 0;
      existingOtp.verified = false;
      await existingOtp.save();
    } else {
      await Otp.create({ phoneNumber, otp, expiresAt });
    }

    // Format phone number for SNS
    const formattedPhoneNumber = '+91' + phoneNumber;
    const message = `Your verification code is: ${otp}. Valid for 10 minutes.`;

    const params = {
      Message: message,
      PhoneNumber: formattedPhoneNumber,
      MessageAttributes: {
        'AWS.SNS.SMS.SenderID': {
          DataType: 'String',
          StringValue: 'VERIFY',
        },
        'AWS.SNS.SMS.SMSType': {
          DataType: 'String',
          StringValue: 'Transactional',
        },
      },
    };

    try {
      const command = new PublishCommand(params);
      const response = await snsClient.send(command);

      return res.status(200).json({
        success: true,
        message: 'OTP sent successfully',
        data: {
          messageId: response.MessageId,
          otp: process.env.NODE_ENV === 'development' ? otp : undefined,
        },
      });
    } catch (snsError) {
      console.error('SNS Error:', snsError);

      if (process.env.NODE_ENV === 'development') {
        return res.status(200).json({
          success: true,
          message: 'OTP generated (SMS sending failed in dev mode)',
          data: { otp, note: 'Development only' },
        });
      }

      return res.status(500).json({
        success: false,
        message: 'Failed to send SMS',
      });
    }
  } catch (error) {
    console.error('Send OTP Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

// Resend OTP
export const resendOTP = async (req, res) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required',
      });
    }

    const otpRecord = await Otp.findOne({ phoneNumber });

    if (!otpRecord) {
      return res.status(404).json({
        success: false,
        message: 'Please request OTP first',
      });
    }

    if (otpRecord.attempts >= 3) {
      return res.status(429).json({
        success: false,
        message: 'Too many attempts. Try again after 30 minutes.',
      });
    }

    const newOtp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    otpRecord.otp = newOtp;
    otpRecord.expiresAt = expiresAt;
    otpRecord.attempts = otpRecord.attempts + 1;
    otpRecord.verified = false;
    await otpRecord.save();

    const formattedPhoneNumber = '+91' + phoneNumber;
    const message = `Your new verification code is: ${newOtp}. Valid for 10 minutes.`;

    const params = {
      Message: message,
      PhoneNumber: formattedPhoneNumber,
      MessageAttributes: {
        'AWS.SNS.SMS.SenderID': { DataType: 'String', StringValue: 'VERIFY' },
        'AWS.SNS.SMS.SMSType': { DataType: 'String', StringValue: 'Transactional' },
      },
    };

    try {
      const command = new PublishCommand(params);
      const response = await snsClient.send(command);

      return res.status(200).json({
        success: true,
        message: 'OTP resent successfully',
        data: {
          messageId: response.MessageId,
          otp: process.env.NODE_ENV === 'development' ? newOtp : undefined,
        },
      });
    } catch (snsError) {
      if (process.env.NODE_ENV === 'development') {
        return res.status(200).json({
          success: true,
          message: 'OTP regenerated (SMS failed in dev mode)',
          data: { otp: newOtp, note: 'Development only' },
        });
      }
      return res.status(500).json({ success: false, message: 'Failed to resend SMS' });
    }
  } catch (error) {
    console.error('Resend OTP Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Verify OTP
export const verifyOTP = async (req, res) => {
  try {
    const { phoneNumber, otp } = req.body;

    if (!phoneNumber || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Phone number and OTP are required',
      });
    }

    const otpRecord = await Otp.findOne({ phoneNumber });

    if (!otpRecord) {
      return res.status(404).json({
        success: false,
        message: 'Please request OTP first',
      });
    }

    if (otpRecord.verified) {
      return res.status(400).json({ success: false, message: 'OTP already verified' });
    }

    if (otpRecord.expiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP expired' });
    }

    if (otpRecord.attempts >= 5) {
      return res.status(429).json({ success: false, message: 'Too many attempts' });
    }

    if (otpRecord.otp !== otp) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      return res.status(400).json({ success: false, message: 'Invalid OTP' });
    }

    otpRecord.verified = true;
    await otpRecord.save();

    // Update lead verification
    let leadVerified = false;
    try {
      const lead = await PublicLead.findOne({ contact: phoneNumber }).sort({ createdAt: -1 });
      if (lead) {
        lead.isVerified = true;
        await lead.save();
        leadVerified = true;
      }
    } catch (leadError) {
      console.error('Error updating lead:', leadError);
    }

    return res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
      data: { phoneNumber, verified: true, leadVerified },
    });
  } catch (error) {
    console.error('Verify OTP Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Check verification status
export const checkVerificationStatus = async (req, res) => {
  try {
    const { phoneNumber } = req.params;

    if (!phoneNumber) {
      return res.status(400).json({ success: false, message: 'Phone number required' });
    }

    const otpRecord = await Otp.findOne({ phoneNumber });

    if (!otpRecord) {
      return res.status(200).json({ success: true, data: { verified: false } });
    }

    let leadVerified = false;
    try {
      const lead = await PublicLead.findOne({ contact: phoneNumber }).sort({ createdAt: -1 });
      leadVerified = lead ? lead.isVerified : false;
    } catch (error) {
      console.error('Error checking lead:', error);
    }

    return res.status(200).json({
      success: true,
      data: {
        phoneNumber: otpRecord.phoneNumber,
        otpVerified: otpRecord.verified,
        leadVerified,
      },
    });
  } catch (error) {
    console.error('Check Status Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};