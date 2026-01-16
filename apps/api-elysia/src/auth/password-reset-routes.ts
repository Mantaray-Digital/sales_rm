import { Elysia, t } from 'elysia';
import { db } from '../db';
import { Resend } from 'resend';

const ForgotPasswordSchema = t.Object({
  email: t.String(),
});

const ResetPasswordSchema = t.Object({
  token: t.String(),
  password: t.String(),
  confirmPassword: t.String(),
});

function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('[Resend] RESEND_API_KEY environment variable is not set');
  }
  return new Resend(apiKey || '');
}

function generateResetToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function getPasswordResetTemplate(resetUrl: string, name?: string): string {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Reset Your Password</title>
      </head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #f97316;">Reset Your Password</h2>
          ${name ? `<p>Hello ${name},</p>` : '<p>Hello,</p>'}
          <p>We received a request to reset your password. Click the button below to reset it:</p>
          <div style="margin: 30px 0;">
            <a href="${resetUrl}"
               style="background-color: #f97316; color: white; padding: 12px 24px;
                      text-decoration: none; border-radius: 6px; display: inline-block;">
              Reset Password
            </a>
          </div>
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #666;">${resetUrl}</p>
          <p><strong>This link will expire in 1 hour.</strong></p>
          <p>If you didn't request a password reset, please ignore this email.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="font-size: 12px; color: #999;">
            This is an automated email from SalesRM. Please do not reply.
          </p>
        </div>
      </body>
    </html>
  `;
}

async function sendPasswordResetEmail(email: string, resetUrl: string, name?: string) {
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'noreply@email.mantaray.digital';
  const apiKey = process.env.RESEND_API_KEY;

  console.log('[Password Reset] Sending email:', { 
    to: email, 
    from: fromEmail, 
    hasApiKey: !!apiKey,
    resetUrlPrefix: resetUrl.substring(0, 50) + '...'
  });

  if (!apiKey) {
    console.error('[Password Reset] RESEND_API_KEY is not set!');
    throw new Error('Email service not configured');
  }

  try {
    const resend = getResendClient();
    const result = await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: 'Reset Your Password',
      html: getPasswordResetTemplate(resetUrl, name),
    });
    console.log('[Password Reset] Email sent successfully:', result);
  } catch (error: any) {
    console.error('[Password Reset] Failed to send email:', {
      error: error?.message,
      name: error?.name,
      statusCode: error?.statusCode,
      details: error,
    });
    throw new Error('Failed to send password reset email');
  }
}

export const passwordResetRoutes = new Elysia({ prefix: '/auth' })

  .post('/forgot-password', async ({ body, set }) => {
    const { email } = body;
    console.log('[Forgot Password] Request received for:', email);

    const user = await db.user.findFirst({
      where: { email, deletedAt: null },
      select: {
        id: true,
        email: true,
        name: true,
        organizationId: true,
        passwordHash: true,
      },
    });

    if (!user || !user.passwordHash) {
      console.log('[Forgot Password] User not found or no password:', { found: !!user, hasPassword: !!user?.passwordHash });
      return {
        message: 'If an account with that email exists, a password reset link has been sent.',
      };
    }

    console.log('[Forgot Password] User found:', { userId: user.id, name: user.name });

    const token = generateResetToken();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1);

    await db.passwordReset.create({
      data: {
        userId: user.id,
        organizationId: user.organizationId,
        email: user.email,
        token,
        expiresAt,
      },
    });

    console.log('[Forgot Password] Reset record created, sending email...');

    const resetUrl = `${process.env.WEB_URL || 'http://localhost:3000'}/reset-password?token=${token}`;
    
    try {
      await sendPasswordResetEmail(user.email, resetUrl, user.name);
      console.log('[Forgot Password] Email sent successfully');
    } catch (error: any) {
      console.error('[Forgot Password] Failed to send email:', error?.message);
    }

    return {
      message: 'If an account with that email exists, a password reset link has been sent.',
    };
  }, { body: ForgotPasswordSchema })

  .post('/reset-password', async ({ body, set }) => {
    const { token, password, confirmPassword } = body;

    if (password !== confirmPassword) {
      set.status = 400;
      throw new Error('Passwords do not match');
    }

    // Password validation
    if (password.length < 8) {
      set.status = 400;
      throw new Error('Password must be at least 8 characters long');
    }

    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);

    if (!hasUpperCase || !hasLowerCase || !hasNumber) {
      set.status = 400;
      throw new Error('Password must contain at least one uppercase letter, one lowercase letter, and one number');
    }

    // Find reset record
    const resetRecord = await db.passwordReset.findUnique({
      where: { token },
    });

    if (!resetRecord) {
      set.status = 400;
      throw new Error('Invalid or expired reset token');
    }

    if (resetRecord.usedAt) {
      set.status = 400;
      throw new Error('This reset token has already been used');
    }

    if (new Date() > resetRecord.expiresAt) {
      set.status = 400;
      throw new Error('Reset token has expired');
    }

    // Hash new password
    const passwordHash = await Bun.password.hash(password, {
      algorithm: 'bcrypt',
      cost: 12,
    });

    // Update user password and increment token version (invalidates all existing tokens)
    await db.user.update({
      where: { id: resetRecord.userId },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
      },
    });

    // Mark reset token as used
    await db.passwordReset.update({
      where: { id: resetRecord.id },
      data: { usedAt: new Date() },
    });

    return {
      message: 'Password has been reset successfully. Please sign in with your new password.',
    };
  }, { body: ResetPasswordSchema })

  .get('/validate-reset-token', async ({ query, set }) => {
    const { token } = query;

    const resetRecord = await db.passwordReset.findUnique({
      where: { token },
    });

    if (!resetRecord) {
      return { valid: false, message: 'Invalid reset token' };
    }

    if (resetRecord.usedAt) {
      return { valid: false, message: 'This reset token has already been used' };
    }

    if (new Date() > resetRecord.expiresAt) {
      return { valid: false, message: 'Reset token has expired' };
    }

    return { valid: true, email: resetRecord.email };
  }, {
    query: t.Object({
      token: t.String(),
    }),
  });
