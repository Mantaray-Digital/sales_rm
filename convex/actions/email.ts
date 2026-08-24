"use node";

import { v } from "convex/values";
import { action } from "../_generated/server";
import { ConvexError } from "convex/values";

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || "noreply@email.mantaray.digital";

interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

async function sendWithResend(params: SendEmailParams): Promise<{ id: string }> {
  if (!RESEND_API_KEY) {
    console.warn("RESEND_API_KEY not configured, skipping email send");
    return { id: "mock-email-id" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM_EMAIL,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
      reply_to: params.replyTo,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to send email: ${error}`);
  }

  return response.json();
}

export const sendPasswordReset = action({
  args: {
    email: v.string(),
    resetUrl: v.string(),
    userName: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 24px;">SalesRM</h1>
        </div>
        <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
          <h2 style="margin-top: 0;">Reset Your Password</h2>
          <p>Hi${args.userName ? ` ${args.userName}` : ""},</p>
          <p>We received a request to reset your password. Click the button below to create a new password:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${args.resetUrl}" style="background-color: #f97316; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block;">Reset Password</a>
          </div>
          <p style="color: #6b7280; font-size: 14px;">This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.</p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
          <p style="color: #9ca3af; font-size: 12px; margin-bottom: 0;">If the button doesn't work, copy and paste this link into your browser:</p>
          <p style="color: #6b7280; font-size: 12px; word-break: break-all;">${args.resetUrl}</p>
        </div>
      </body>
      </html>
    `;

    const text = `
Reset Your Password

Hi${args.userName ? ` ${args.userName}` : ""},

We received a request to reset your password. Visit the link below to create a new password:

${args.resetUrl}

This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.
    `.trim();

    const result = await sendWithResend({
      to: args.email,
      subject: "Reset Your SalesRM Password",
      html,
      text,
    });

    return { success: true, emailId: result.id };
  },
});

export const sendInvitation = action({
  args: {
    email: v.string(),
    inviteUrl: v.string(),
    organizationName: v.string(),
    inviterName: v.string(),
    role: v.string(),
  },
  handler: async (_ctx, args) => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 24px;">SalesRM</h1>
        </div>
        <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
          <h2 style="margin-top: 0;">You're Invited!</h2>
          <p>${args.inviterName} has invited you to join <strong>${args.organizationName}</strong> on SalesRM as a <strong>${args.role}</strong>.</p>
          <p>SalesRM is a powerful CRM platform designed to help sales teams manage contacts, track deals, and close more business.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${args.inviteUrl}" style="background-color: #f97316; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block;">Accept Invitation</a>
          </div>
          <p style="color: #6b7280; font-size: 14px;">This invitation will expire in 7 days.</p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
          <p style="color: #9ca3af; font-size: 12px; margin-bottom: 0;">If the button doesn't work, copy and paste this link into your browser:</p>
          <p style="color: #6b7280; font-size: 12px; word-break: break-all;">${args.inviteUrl}</p>
        </div>
      </body>
      </html>
    `;

    const text = `
You're Invited to SalesRM!

${args.inviterName} has invited you to join ${args.organizationName} on SalesRM as a ${args.role}.

SalesRM is a powerful CRM platform designed to help sales teams manage contacts, track deals, and close more business.

Accept your invitation: ${args.inviteUrl}

This invitation will expire in 7 days.
    `.trim();

    const result = await sendWithResend({
      to: args.email,
      subject: `You're invited to join ${args.organizationName} on SalesRM`,
      html,
      text,
    });

    return { success: true, emailId: result.id };
  },
});

export const sendSequenceEmail = action({
  args: {
    to: v.string(),
    subject: v.string(),
    body: v.string(),
    replyTo: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        ${args.body}
      </body>
      </html>
    `;

    const text = args.body.replace(/<[^>]*>/g, "");

    const result = await sendWithResend({
      to: args.to,
      subject: args.subject,
      html,
      text,
      replyTo: args.replyTo,
    });

    return { success: true, emailId: result.id };
  },
});

export const sendTaskReminder = action({
  args: {
    email: v.string(),
    userName: v.string(),
    taskTitle: v.string(),
    taskUrl: v.string(),
    dueDate: v.string(),
  },
  handler: async (_ctx, args) => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 24px;">SalesRM</h1>
        </div>
        <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
          <h2 style="margin-top: 0;">Task Reminder</h2>
          <p>Hi ${args.userName},</p>
          <p>This is a reminder that you have a task due soon:</p>
          <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 20px; margin: 20px 0;">
            <h3 style="margin: 0 0 10px 0; color: #111827;">${args.taskTitle}</h3>
            <p style="margin: 0; color: #6b7280;">Due: ${args.dueDate}</p>
          </div>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${args.taskUrl}" style="background-color: #f97316; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block;">View Task</a>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
Task Reminder

Hi ${args.userName},

This is a reminder that you have a task due soon:

${args.taskTitle}
Due: ${args.dueDate}

View task: ${args.taskUrl}
    `.trim();

    const result = await sendWithResend({
      to: args.email,
      subject: `Task Reminder: ${args.taskTitle}`,
      html,
      text,
    });

    return { success: true, emailId: result.id };
  },
});

export const sendDealWonNotification = action({
  args: {
    email: v.string(),
    userName: v.string(),
    dealName: v.string(),
    dealValue: v.string(),
    closedBy: v.string(),
  },
  handler: async (_ctx, args) => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 24px;">🎉 Deal Won!</h1>
        </div>
        <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
          <p>Hi ${args.userName},</p>
          <p>Great news! A deal has been closed won:</p>
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 20px; margin: 20px 0;">
            <h3 style="margin: 0 0 10px 0; color: #166534;">${args.dealName}</h3>
            <p style="margin: 0 0 5px 0; color: #15803d; font-size: 24px; font-weight: bold;">${args.dealValue}</p>
            <p style="margin: 0; color: #6b7280;">Closed by: ${args.closedBy}</p>
          </div>
          <p>Congratulations to the team!</p>
        </div>
      </body>
      </html>
    `;

    const text = `
🎉 Deal Won!

Hi ${args.userName},

Great news! A deal has been closed won:

${args.dealName}
Value: ${args.dealValue}
Closed by: ${args.closedBy}

Congratulations to the team!
    `.trim();

    const result = await sendWithResend({
      to: args.email,
      subject: `🎉 Deal Won: ${args.dealName}`,
      html,
      text,
    });

    return { success: true, emailId: result.id };
  },
});

/**
 * One-time sign-in code for the Plato quotation builder.
 *
 * Called only by the quotes-auth HTTP endpoints, which have already confirmed
 * the address belongs to an active account. The code is plain text here
 * because an email is the delivery channel; only its hash is ever stored.
 */
export const sendQuotesLoginCode = action({
  args: {
    to: v.string(),
    name: v.string(),
    code: v.string(),
    minutes: v.number(),
  },
  handler: async (_ctx, args) => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:24px;background:#f6f6f1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#171915;">
        <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #d5dbd3;border-radius:16px;padding:32px;">
          <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#c9481c;">Plato Quotations</p>
          <h1 style="margin:0 0 12px;font-size:20px;">Your sign-in code</h1>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#525d54;">
            Hi ${args.name}, use this code to sign in to the quotation builder.
          </p>
          <p style="margin:0 0 20px;font-size:34px;font-weight:700;letter-spacing:0.18em;font-variant-numeric:tabular-nums;">${args.code}</p>
          <p style="margin:0;font-size:12px;line-height:1.6;color:#6d776f;">
            It expires in ${args.minutes} minutes and can be used once.
            If you didn't ask for it, you can ignore this email — nobody can sign in without it.
          </p>
        </div>
      </body>
      </html>
    `;

    await sendWithResend({
      to: args.to,
      subject: `${args.code} is your Plato Quotations sign-in code`,
      html,
    });

    return null;
  },
});
