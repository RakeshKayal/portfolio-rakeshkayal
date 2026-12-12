import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false, error: "Method not allowed." });
  }

  try {
    const { name, email, subject, message } = req.body || {};

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields. Please provide your name, email, and message."
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) {
      return res.status(400).json({
        success: false,
        error: "Please provide a valid email address."
      });
    }

    if (!resend) {
      return res.status(503).json({
        success: false,
        error: "Email delivery is not configured on the server."
      });
    }

    const cleanName = String(name).trim();
    const cleanEmail = String(email).trim();
    const cleanSubject = String(subject || "Portfolio Inquiry for Rakesh Kayal").trim();
    const cleanMessage = String(message).trim();
    const from = process.env.RESEND_FROM || "onboarding@resend.dev";

    const sentMail = await resend.emails.send({
      from,
      to: "rakeshkayal276@gmail.com",
      replyTo: cleanEmail,
      subject: cleanSubject,
      text: `New portfolio inquiry\n\nName: ${cleanName}\nEmail: ${cleanEmail}\n\n${cleanMessage}`,
      html: `
        <h2>New portfolio inquiry</h2>
        <p><strong>Name:</strong> ${escapeHtml(cleanName)}</p>
        <p><strong>Email:</strong> ${escapeHtml(cleanEmail)}</p>
        <p><strong>Message:</strong></p>
        <p>${escapeHtml(cleanMessage).replace(/\n/g, "<br>")}</p>
      `
    });

    if (sentMail.error) {
      throw new Error(sentMail.error.message);
    }

    return res.status(200).json({
      success: true,
      message: "Message successfully sent to Rakesh Kayal.",
      dispatchedTo: "rakeshkayal276@gmail.com",
      messageId: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      mailMessageId: sentMail.data?.id
    });
  } catch (error: any) {
    console.error("[MAIL ERROR]", error);
    return res.status(500).json({
      success: false,
      error: "Server could not send your message. Please try again later."
    });
  }
}
