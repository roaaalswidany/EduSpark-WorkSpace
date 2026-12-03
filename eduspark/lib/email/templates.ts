import type { MailMessage } from "./mailer";

export const appUrl = () =>
  (process.env.NEXTAUTH_URL ?? "http://localhost:3000").replace(/\/+$/, "");

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, bodyHtml: string, ctaUrl?: string, ctaLabel?: string) {
  const year = new Date().getFullYear();
  return `<!doctype html><html dir="auto"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Cairo',Arial,sans-serif;line-height:1.6">
  <div style="display:none;max-height:0;max-width:0;opacity:0;overflow:hidden">${esc(title)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5">
    <tr><td align="center" style="padding:40px 16px">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e4e4e7">
        <tr><td style="background:linear-gradient(135deg,#10b981 0%,#059669 100%);padding:28px 32px">
          <table role="presentation" width="100%"><tr>
            <td style="color:#ffffff;font-size:20px;font-weight:800">&#9889; EduSpark</td>
          </tr></table>
        </td></tr>
        <tr><td style="padding:32px 32px 24px">
          <h1 style="margin:0 0 16px;font-size:22px;color:#18181b;line-height:1.3;font-weight:700">${esc(title)}</h1>
          <div style="color:#3f3f46;font-size:15px;line-height:1.7">${bodyHtml}</div>
          ${ctaUrl ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0"><tr><td style="background:#10b981;border-radius:10px"><a href="${esc(ctaUrl)}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px">${esc(ctaLabel ?? "Open")}</a></td></tr></table>
          <p style="margin:16px 0 0;font-size:12px;color:#71717a;word-break:break-all">${esc(ctaUrl)}</p>` : ""}
        </td></tr>
        <tr><td style="background:#fafafa;padding:20px 32px;border-top:1px solid #e4e4e7">
          <p style="margin:0;font-size:12px;color:#71717a">&copy; ${year} EduSpark &middot; جميع الحقوق محفوظة</p>
          <p style="margin:4px 0 0;font-size:12px;color:#a1a1aa">If you didn&rsquo;t request this email, you can safely ignore it.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

export function verificationEmail(to: string, name: string, url: string): MailMessage {
  return {
    to,
    subject: "Verify your EduSpark email · تأكيد بريدك الإلكتروني",
    text: `Hi ${name},\n\nConfirm your email address:\n${url}\n\nThis link expires in 24 hours.\n\nمرحبًا ${name}، أكّد بريدك الإلكتروني عبر الرابط أعلاه (صالح 24 ساعة).`,
    html: layout("Confirm your email address", `<p>Hi ${esc(name)}, confirm your email to unlock ordering, certification and publishing.</p><p dir="rtl">مرحبًا ${esc(name)}، أكّد بريدك الإلكتروني (الرابط صالح 24 ساعة).</p>`, url, "Confirm email"),
  };
}

export function passwordResetEmail(to: string, name: string, url: string): MailMessage {
  return {
    to,
    subject: "Reset your EduSpark password · إعادة تعيين كلمة المرور",
    text: `Hi ${name},\n\nReset your password:\n${url}\n\nThis link expires in 1 hour and can be used once.\n\nمرحبًا ${name}، لإعادة تعيين كلمة المرور استخدم الرابط أعلاه (صالح ساعة واحدة).`,
    html: layout("Reset your password", `<p>Hi ${esc(name)}, use the button below to choose a new password. The link expires in 1 hour and works once.</p><p dir="rtl">رابط إعادة التعيين صالح لمدة ساعة ويُستخدم مرة واحدة.</p>`, url, "Choose a new password"),
  };
}

export function passwordChangedEmail(to: string, name: string): MailMessage {
  return {
    to,
    subject: "Your EduSpark password was changed · تم تغيير كلمة المرور",
    text: `Hi ${name},\n\nYour password was just changed. If this was not you, reset it immediately and contact support.`,
    html: layout("Your password was changed", `<p>Hi ${esc(name)}, your password was just changed. If this was not you, reset it immediately.</p>`),
  };
}


// ─────────────────────────────────────────────────────────────────────────
// Admin action notifications (sent to affected users)
// ─────────────────────────────────────────────────────────────────────────

const ROLE_LABELS: Record<string, string> = {
  STUDENT: "Student",
  CLIENT: "Client",
  CREATOR: "Creator",
  ADMIN: "Administrator",
};

export function accountSuspendedEmail(
  to: string,
  name: string,
  reason?: string
): MailMessage {
  return {
    to,
    subject: "Your EduSpark account has been suspended",
    text: `Hi ${name},\n\nYour EduSpark account has been suspended by an administrator.${
      reason ? `\n\nReason: ${reason}` : ""
    }\n\nIf you believe this was a mistake, please contact support.`,
    html: layout(
      "Account suspended",
      `<p>Hi ${esc(name)},</p>
       <p>Your EduSpark account has been <strong style="color:#f87171">suspended</strong> by an administrator.</p>
       ${
         reason
           ? `<p style="background:#1e293b;padding:12px;border-radius:8px;border-left:3px solid #f87171"><strong>Reason:</strong> ${esc(reason)}</p>`
           : ""
       }
       <p>If you believe this was a mistake, please contact support.</p>`
    ),
  };
}

export function accountReactivatedEmail(to: string, name: string): MailMessage {
  return {
    to,
    subject: "Your EduSpark account has been reactivated",
    text: `Hi ${name},\n\nGood news — your EduSpark account has been reactivated.\n\nSign in again: ${appUrl()}/auth/login`,
    html: layout(
      "Account reactivated",
      `<p>Hi ${esc(name)},</p>
       <p>Good news — your EduSpark account has been <strong style="color:#34d399">reactivated</strong>.</p>
       <p>You can now sign in and continue using the platform.</p>`,
      `${appUrl()}/auth/login`,
      "Sign in"
    ),
  };
}

export function roleChangedEmail(
  to: string,
  name: string,
  oldRole: string,
  newRole: string
): MailMessage {
  const oldLabel = ROLE_LABELS[oldRole] ?? oldRole;
  const newLabel = ROLE_LABELS[newRole] ?? newRole;
  return {
    to,
    subject: `Your EduSpark role was updated to ${newLabel}`,
    text: `Hi ${name},\n\nYour role on EduSpark has been changed from ${oldLabel} to ${newLabel} by an administrator.`,
    html: layout(
      "Your role was updated",
      `<p>Hi ${esc(name)},</p>
       <p>Your role on EduSpark has been changed by an administrator:</p>
       <p style="font-size:16px;text-align:center;padding:16px;background:#1e293b;border-radius:8px;margin:20px 0">
         <span style="color:#94a3b8">${esc(oldLabel)}</span>
         <span style="color:#818cf8;margin:0 8px">→</span>
         <strong style="color:#f1f5f9">${esc(newLabel)}</strong>
       </p>`,
      appUrl(),
      "Open EduSpark"
    ),
  };
}

export function courseArchivedEmail(
  to: string,
  name: string,
  courseTitle: string,
  reason?: string
): MailMessage {
  return {
    to,
    subject: `Your course "${courseTitle}" has been archived`,
    text: `Hi ${name},\n\nYour course "${courseTitle}" has been archived by an administrator and is no longer visible to students.${
      reason ? `\n\nReason: ${reason}` : ""
    }`,
    html: layout(
      "Course archived",
      `<p>Hi ${esc(name)},</p>
       <p>Your course <strong>"${esc(courseTitle)}"</strong> has been archived by an administrator and is no longer visible to students.</p>
       ${
         reason
           ? `<p style="background:#1e293b;padding:12px;border-radius:8px;border-left:3px solid #f59e0b"><strong>Reason:</strong> ${esc(reason)}</p>`
           : ""
       }
       <p>If you have questions, please contact support.</p>`,
      `${appUrl()}/dashboard/creator/courses`,
      "View my courses"
    ),
  };
}

export function courseApprovedEmail(
  to: string,
  name: string,
  courseTitle: string,
  note?: string
): MailMessage {
  return {
    to,
    subject: `Your course "${courseTitle}" is now published`,
    text: `Hi ${name},\n\nGood news — your course "${courseTitle}" was approved by an administrator and is now visible to students.${
      note ? `\n\nReviewer note: ${note}` : ""
    }`,
    html: layout(
      "Course approved",
      `<p>Hi ${esc(name)},</p>
       <p>Good news — your course <strong>"${esc(courseTitle)}"</strong> was approved by an administrator and is now visible to students.</p>
       ${
         note
           ? `<p style="background:#1e293b;padding:12px;border-radius:8px;border-left:3px solid #10b981"><strong>Reviewer note:</strong> ${esc(note)}</p>`
           : ""
       }`,
      `${appUrl()}/dashboard/creator/courses`,
      "View my courses"
    ),
  };
}

export function courseRejectedEmail(
  to: string,
  name: string,
  courseTitle: string,
  note: string
): MailMessage {
  return {
    to,
    subject: `Changes requested for "${courseTitle}"`,
    text: `Hi ${name},\n\nYour course "${courseTitle}" was reviewed and needs changes before it can be published.\n\nReviewer note: ${note}\n\nThe course is back in draft. Update it and submit it for review again.`,
    html: layout(
      "Changes requested",
      `<p>Hi ${esc(name)},</p>
       <p>Your course <strong>"${esc(courseTitle)}"</strong> was reviewed and needs changes before it can be published.</p>
       <p style="background:#1e293b;padding:12px;border-radius:8px;border-left:3px solid #f59e0b"><strong>Reviewer note:</strong> ${esc(note)}</p>
       <p>The course is back in draft. Update it and submit it for review again.</p>`,
      `${appUrl()}/dashboard/creator/courses`,
      "Edit my course"
    ),
  };
}

export function serviceApprovedEmail(
  to: string,
  name: string,
  serviceTitle: string,
  note?: string
): MailMessage {
  return {
    to,
    subject: `Your service "${serviceTitle}" is now live`,
    text: `Hi ${name},\n\nGood news — your service "${serviceTitle}" was approved by an administrator and is now visible in the marketplace.${
      note ? `\n\nReviewer note: ${note}` : ""
    }`,
    html: layout(
      "Service approved",
      `<p>Hi ${esc(name)},</p>
       <p>Good news — your service <strong>"${esc(serviceTitle)}"</strong> was approved by an administrator and is now visible in the marketplace.</p>
       ${
         note
           ? `<p style="background:#1e293b;padding:12px;border-radius:8px;border-left:3px solid #10b981"><strong>Reviewer note:</strong> ${esc(note)}</p>`
           : ""
       }`,
      `${appUrl()}/dashboard/creator/services`,
      "View my services"
    ),
  };
}

export function serviceRejectedEmail(
  to: string,
  name: string,
  serviceTitle: string,
  note: string
): MailMessage {
  return {
    to,
    subject: `Changes requested for "${serviceTitle}"`,
    text: `Hi ${name},\n\nYour service "${serviceTitle}" was reviewed and needs changes before it can go live.\n\nReviewer note: ${note}\n\nThe service is paused. Update it and submit it for review again.`,
    html: layout(
      "Changes requested",
      `<p>Hi ${esc(name)},</p>
       <p>Your service <strong>"${esc(serviceTitle)}"</strong> was reviewed and needs changes before it can go live.</p>
       <p style="background:#1e293b;padding:12px;border-radius:8px;border-left:3px solid #f59e0b"><strong>Reviewer note:</strong> ${esc(note)}</p>
       <p>The service is paused. Update it and submit it for review again.</p>`,
      `${appUrl()}/dashboard/creator/services`,
      "Edit my service"
    ),
  };
}

export function serviceArchivedEmail(
  to: string,
  name: string,
  serviceTitle: string,
  reason?: string
): MailMessage {
  return {
    to,
    subject: `Your service "${serviceTitle}" has been archived`,
    text: `Hi ${name},\n\nYour service "${serviceTitle}" has been archived by an administrator and is no longer visible in the marketplace.${
      reason ? `\n\nReason: ${reason}` : ""
    }`,
    html: layout(
      "Service archived",
      `<p>Hi ${esc(name)},</p>
       <p>Your service <strong>"${esc(serviceTitle)}"</strong> has been archived by an administrator and is no longer visible in the marketplace.</p>
       ${
         reason
           ? `<p style="background:#1e293b;padding:12px;border-radius:8px;border-left:3px solid #f59e0b"><strong>Reason:</strong> ${esc(reason)}</p>`
           : ""
       }
       <p>If you have questions, please contact support.</p>`,
      `${appUrl()}/dashboard/creator/services`,
      "View my services"
    ),
  };
}

// ============================================================
// Additional templates (M6): welcome, order, certificate, milestone
// ============================================================

export function welcomeEmail(to: string, name: string): MailMessage {
  const url = `${appUrl()}/dashboard`;
  return {
    to,
    subject: "Welcome to EduSpark · أهلاً بك في EduSpark",
    text: `Hi ${name},\n\nWelcome to EduSpark!\n\nBrowse courses: ${appUrl()}/courses\n\n${url}\n\nمرحباً ${name}، أهلاً بك في EduSpark! ابدأ رحلتك الآن.`,
    html: layout(
      "Welcome to EduSpark 🎉",
      `<p>Hi ${esc(name)},</p>
       <p>Welcome aboard! Here&rsquo;s what you can do next:</p>
       <ul style="padding-inline-start:20px;margin:12px 0">
         <li><strong>Browse courses</strong> — from web dev to data science</li>
         <li><strong>Earn certificates</strong> — pass a quiz to unlock your credential</li>
         <li><strong>Hire or sell</strong> — become a verified creator after certification</li>
       </ul>
       <p dir="rtl" style="border-inline-start:3px solid #10b981;padding-inline-start:12px;margin:16px 0;color:#52525b">مرحباً ${esc(name)}، أهلاً بك في EduSpark! ابدأ رحلتك التعليمية الآن.</p>`,
      url,
      "Go to Dashboard"
    ),
  };
}

export function orderConfirmationEmail(
  to: string,
  name: string,
  orderId: string,
  serviceTitle: string,
  price: string
): MailMessage {
  const url = `${appUrl()}/dashboard/orders`;
  return {
    to,
    subject: "Order confirmed · تم تأكيد طلبك",
    text: `Hi ${name},\n\nYour order is confirmed.\nOrder: ${orderId}\nService: ${serviceTitle}\nPrice: ${price}\n\n${url}`,
    html: layout(
      "Order confirmed ✅",
      `<p>Hi ${esc(name)},</p>
       <p>Your order has been confirmed. The creator has been notified.</p>
       <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fafafa;border:1px solid #e4e4e7;border-radius:12px;margin:16px 0">
         <tr><td style="padding:16px">
           <p style="margin:0 0 8px;color:#52525b;font-size:13px">Order ID: <strong style="color:#18181b">${esc(orderId)}</strong></p>
           <p style="margin:0 0 8px;color:#52525b;font-size:13px">Service: <strong style="color:#18181b">${esc(serviceTitle)}</strong></p>
           <p style="margin:0;color:#52525b;font-size:13px">Price: <strong style="color:#10b981;font-size:16px">${esc(price)}</strong></p>
         </td></tr>
       </table>
       <p dir="rtl">مرحباً ${esc(name)}، تم تأكيد طلبك.</p>`,
      url,
      "View Order"
    ),
  };
}

export function certificateIssuedEmail(
  to: string,
  name: string,
  courseTitle: string,
  credentialId: string
): MailMessage {
  const url = `${appUrl()}/verify/${encodeURIComponent(credentialId)}`;
  return {
    to,
    subject: "Certificate issued · تم إصدار شهادتك",
    text: `Congratulations ${name}!\n\nYou earned a certificate for: ${courseTitle}\n\nCredential ID: ${credentialId}\n\nVerify at: ${url}`,
    html: layout(
      "Certificate issued 🎓",
      `<p>Congratulations ${esc(name)}! 🎉</p>
       <p>You&rsquo;ve successfully completed <strong>${esc(courseTitle)}</strong>.</p>
       <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border:1px solid #10b98130;border-radius:12px;margin:16px 0">
         <tr><td style="padding:20px">
           <p style="margin:0 0 8px;color:#059669;font-size:13px;font-weight:700">CREDENTIAL ID</p>
           <p style="margin:0;color:#18181b;font-size:14px;font-family:monospace;word-break:break-all">${esc(credentialId)}</p>
         </td></tr>
       </table>
       <p dir="rtl">تهانينا ${esc(name)}! حصلت على شهادة في ${esc(courseTitle)}.</p>`,
      url,
      "View Certificate"
    ),
  };
}

export function milestoneUpdateEmail(
  to: string,
  name: string,
  projectTitle: string,
  milestoneTitle: string,
  status: string
): MailMessage {
  const url = `${appUrl()}/dashboard/projects`;
  return {
    to,
    subject: "Project update · تحديث على مشروعك",
    text: `Hi ${name},\n\nProject: ${projectTitle}\nMilestone: ${milestoneTitle}\nStatus: ${status}\n\n${url}`,
    html: layout(
      "Project update",
      `<p>Hi ${esc(name)},</p>
       <p>There&rsquo;s an update on your project:</p>
       <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fafafa;border:1px solid #e4e4e7;border-radius:12px;margin:16px 0">
         <tr><td style="padding:16px">
           <p style="margin:0 0 8px;color:#52525b;font-size:13px">Project: <strong style="color:#18181b">${esc(projectTitle)}</strong></p>
           <p style="margin:0 0 8px;color:#52525b;font-size:13px">Milestone: <strong style="color:#18181b">${esc(milestoneTitle)}</strong></p>
           <p style="margin:0;color:#52525b;font-size:13px">Status: <strong style="color:#10b981">${esc(status)}</strong></p>
         </td></tr>
       </table>
       <p dir="rtl">مرحباً ${esc(name)}، هناك تحديث على مشروعك.</p>`,
      url,
      "View Project"
    ),
  };
}