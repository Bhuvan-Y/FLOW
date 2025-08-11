import emailjs from '@emailjs/browser';

const SERVICE_ID = 'service_qbq9p2o';
const PUBLIC_KEY = 'zRmTc_6MQpVYIeNXH';
const ADMIN_VERIFICATION_TEMPLATE_ID = 'template_vgifs54'; // Template for both master email and admin verification
const MEMBER_INVITATION_TEMPLATE_ID = 'template_io3w1nc'; // Template for member invitations

// Initialize EmailJS
emailjs.init(PUBLIC_KEY);

function generateOTP() {
    // Generate a 6-digit OTP
    return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function sendAdminVerificationOTP(masterEmail, adminEmail = null) {
    if (!masterEmail) {
        throw new Error('Master email is required');
    }
    try {
        const otp = generateOTP();
        const templateParams = {
            to_email: masterEmail,
            admin_email: adminEmail, // Will be null for master email verification
            otp: otp,
            verification_type: adminEmail ? 'admin_creation' : 'master_email_setup'
        };
        const response = await emailjs.send(
            SERVICE_ID,
            ADMIN_VERIFICATION_TEMPLATE_ID,
            templateParams
        );
        if (response.status === 200) {
            return { success: true, otp };
        } else {
            throw new Error('Failed to send email');
        }
    } catch (error) {
        console.error('Error sending OTP:', error);
        return {
            success: false,
            error: error.message || 'Failed to send verification code'
        };
    }
}

export async function sendMemberInvitation(memberEmail, adminEmail) {
    if (!memberEmail || !adminEmail) {
        throw new Error('Member and admin emails are required');
    }
    try {
        const templateParams = {
            to_email: memberEmail,
            admin_email: adminEmail,
            invitation_link: `${window.location.origin}/join?email=${encodeURIComponent(memberEmail)}&token=${Date.now()}`
        };
        const response = await emailjs.send(
            SERVICE_ID,
            MEMBER_INVITATION_TEMPLATE_ID,
            templateParams
        );
        return { success: response.status === 200 };
    } catch (error) {
        console.error('Error sending invitation:', error);
        return {
            success: false,
            error: error.message || 'Failed to send invitation'
        };
    }
}