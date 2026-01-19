import { Elysia, t } from 'elysia';
import { db } from '../db';
import { Resend } from 'resend';
import { randomBytes } from 'crypto';

const CreateInvitationSchema = t.Object({
  email: t.String({ format: 'email' }),
  customRoleId: t.Optional(t.String()),
  teamId: t.Optional(t.String()),
});

function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('[Resend] RESEND_API_KEY environment variable is not set');
  }
  return new Resend(apiKey || '');
}

function getInvitationEmailTemplate(inviteUrl: string, orgName: string, inviterName: string): string {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>You're Invited to Join ${orgName}</title>
      </head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #f97316;">You're Invited!</h2>
          <p>Hello,</p>
          <p><strong>${inviterName}</strong> has invited you to join <strong>${orgName}</strong> on SalesRM.</p>
          <p>Click the button below to accept the invitation and set up your account:</p>
          <div style="margin: 30px 0;">
            <a href="${inviteUrl}"
               style="background-color: #f97316; color: white; padding: 12px 24px;
                      text-decoration: none; border-radius: 6px; display: inline-block;">
              Accept Invitation
            </a>
          </div>
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #666;">${inviteUrl}</p>
          <p><strong>This invitation will expire in 7 days.</strong></p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="font-size: 12px; color: #999;">
            This is an automated email from SalesRM. Please do not reply.
          </p>
        </div>
      </body>
    </html>
  `;
}

async function sendInvitationEmail(email: string, inviteUrl: string, orgName: string, inviterName: string) {
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'noreply@email.mantaray.digital';
  const apiKey = process.env.RESEND_API_KEY;

  console.log('[Invitation] Sending email:', { 
    to: email, 
    from: fromEmail, 
    hasApiKey: !!apiKey,
    orgName,
    inviterName,
  });

  if (!apiKey) {
    console.error('[Invitation] RESEND_API_KEY is not set!');
    throw new Error('Email service not configured');
  }

  try {
    const resend = getResendClient();
    const result = await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: `You're invited to join ${orgName} on SalesRM`,
      html: getInvitationEmailTemplate(inviteUrl, orgName, inviterName),
    });
    console.log('[Invitation] Email sent successfully:', result);
    return result;
  } catch (error: any) {
    console.error('[Invitation] Failed to send email:', {
      error: error?.message,
      name: error?.name,
      statusCode: error?.statusCode,
      details: error,
    });
    throw new Error('Failed to send invitation email');
  }
}

export const invitationRoutes = new Elysia({ prefix: '/invitations' })

  .get('/', async ({ user }) => {
    const invitations = await db.invitation.findMany({
      where: { 
        organizationId: user.organizationId,
      },
      include: {
        invitedBy: { select: { id: true, name: true, avatarUrl: true } },
        customRole: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const teamsMap = new Map<string, { id: string; name: string }>();
    const teamIds = invitations.map(i => i.teamId).filter(Boolean) as string[];
    if (teamIds.length > 0) {
      const teams = await db.team.findMany({
        where: { id: { in: teamIds } },
        select: { id: true, name: true },
      });
      teams.forEach(t => teamsMap.set(t.id, t));
    }

    return invitations.map(inv => ({
      ...inv,
      team: inv.teamId ? teamsMap.get(inv.teamId) || null : null,
    }));
  })

  .post('/', async ({ user, body, set }) => {
    const { email, customRoleId, teamId } = body;

    const existingUser = await db.user.findUnique({ where: { email } });
    if (existingUser) {
      set.status = 400;
      throw new Error('A user with this email already exists');
    }

    const existingInvitation = await db.invitation.findFirst({
      where: { 
        email, 
        organizationId: user.organizationId,
        status: 'PENDING',
        expiresAt: { gt: new Date() },
      },
    });
    if (existingInvitation) {
      set.status = 400;
      throw new Error('An active invitation already exists for this email');
    }

    const org = await db.organization.findUnique({
      where: { id: user.organizationId },
      include: { _count: { select: { users: true } } },
    });

    if (!org) {
      set.status = 404;
      throw new Error('Organization not found');
    }

    if (org._count.users >= org.userLimit) {
      set.status = 400;
      throw new Error('Organization user limit reached');
    }

    const inviter = await db.user.findUnique({
      where: { id: user.id },
      select: { name: true },
    });

    const token = randomBytes(32).toString('hex');
    const invitation = await db.invitation.create({
      data: {
        email,
        token,
        organizationId: user.organizationId,
        invitedById: user.id,
        customRoleId: customRoleId || null,
        teamId: teamId || null,
        status: 'PENDING',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      include: {
        invitedBy: { select: { id: true, name: true, avatarUrl: true } },
        customRole: { select: { id: true, name: true } },
      },
    });

    let team = null;
    if (teamId) {
      team = await db.team.findUnique({
        where: { id: teamId },
        select: { id: true, name: true },
      });
    }

    const inviteUrl = `${process.env.WEB_URL || 'http://localhost:3000'}/invite/${token}`;
    
    try {
      await sendInvitationEmail(
        email, 
        inviteUrl, 
        org.name, 
        inviter?.name || 'A team member'
      );
    } catch (error: any) {
      console.error('[Invitation] Email failed but invitation created:', error?.message);
    }

    return {
      ...invitation,
      team,
    };
  }, { body: CreateInvitationSchema })

  .delete('/:id', async ({ user, params, set }) => {
    const invitation = await db.invitation.findFirst({
      where: { 
        id: params.id, 
        organizationId: user.organizationId,
      },
    });

    if (!invitation) {
      set.status = 404;
      throw new Error('Invitation not found');
    }

    if (invitation.status === 'ACCEPTED') {
      set.status = 400;
      throw new Error('Cannot cancel an accepted invitation');
    }

    await db.invitation.update({
      where: { id: params.id },
      data: { status: 'REVOKED' },
    });

    return { message: 'Invitation cancelled successfully' };
  });

export const invitationRoutesRaw = invitationRoutes;

export const publicInvitationRoutes = new Elysia({ prefix: '/invitations' })
  .get('/:token', async ({ params, set }) => {
    const invitation = await db.invitation.findFirst({
      where: {
        token: params.token,
        acceptedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: {
        organization: { select: { id: true, name: true } },
        invitedBy: { select: { id: true, name: true } },
      },
    });

    if (!invitation) {
      set.status = 404;
      throw new Error('Invitation not found or expired');
    }

    return invitation;
  })
  .post('/:token/accept', async ({ params, body, set }) => {
    const { password, name } = body as { password: string; name: string };
    const bcrypt = await import('bcryptjs');

    const invitation = await db.invitation.findFirst({
      where: {
        token: params.token,
        acceptedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!invitation) {
      set.status = 404;
      throw new Error('Invitation not found or expired');
    }

    const existingUser = await db.user.findUnique({
      where: { email: invitation.email },
    });

    if (existingUser) {
      set.status = 400;
      throw new Error('User with this email already exists');
    }

    const passwordHash = await bcrypt.default.hash(password, 10);

    const [user] = await db.$transaction([
      db.user.create({
        data: {
          email: invitation.email,
          name: name || invitation.email.split('@')[0],
          passwordHash,
          organizationId: invitation.organizationId,
          customRoleId: invitation.customRoleId,
          teamId: invitation.teamId,
          role: invitation.role,
        },
      }),
      db.invitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date(), status: 'ACCEPTED' },
      }),
    ]);

    return { message: 'Invitation accepted', userId: user.id };
  });
