import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { isValidEmail, isValidName, isValidPhone } from "@/lib/validation";
import { clientIp, detectBot, escapeHtml, isRateLimited, looksRandom } from "@/lib/formGuard";

let _ses: SESClient | null = null;
function getSesClient() {
  if (!_ses) {
    const region = process.env.AWS_REGION;
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
    if (!region || !accessKeyId || !secretAccessKey) {
      throw new Error("Missing AWS SES environment variables");
    }
    _ses = new SESClient({
      region,
      credentials: { accessKeyId: accessKeyId.trim(), secretAccessKey: secretAccessKey.trim() },
    });
  }
  return _ses;
}

const FROM_EMAIL = process.env.SES_FROM_EMAIL || "noreply@designpovindia.com";
const TO_EMAIL = process.env.MAIL_MARKETING || "marketing@designpovindia.com";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    // Bots: pretend it worked, but save and send nothing.
    const bot = detectBot(body);
    if (bot) {
      console.warn(`[contact] Dropped bot submission (${bot}) from ${clientIp(req)}`);
      return NextResponse.json({ success: true });
    }
    if (isRateLimited(clientIp(req))) {
      return NextResponse.json({ error: "Too many messages. Please try again in a few minutes." }, { status: 429 });
    }

    const name = str(body.name, 120);
    const email = str(body.email, 200);
    const contact = str(body.contact, 30);
    const organization = str(body.organization, 200);
    const designation = str(body.designation, 200);
    const location = str(body.location, 200);
    const message = str(body.message, 5000);

    if (!isValidName(name) || !isValidEmail(email)) {
      return NextResponse.json({ error: "Please enter your full name and a valid email address." }, { status: 400 });
    }
    if (contact && !isValidPhone(contact)) {
      return NextResponse.json({ error: "Please enter a valid phone number." }, { status: 400 });
    }
    // Two or more fields of random-letter filler is a bot, not a person.
    if ([name, contact, organization, designation, location, message].filter(looksRandom).length >= 2) {
      console.warn(`[contact] Rejected random-text submission from ${clientIp(req)}`);
      return NextResponse.json({ error: "Please check the details you entered and try again." }, { status: 400 });
    }

    const supabase = createServerClient();

    // 1. Save to submissions table
    const { data, error } = await supabase
      .from('submissions')
      .insert([{
        type: 'contact',
        category: 'Contact Page',
        name,
        email,
        contact: contact || null,
        created_at: new Date().toISOString(),
      }])
      .select()
      .single();

    if (error) {
      console.error('[contact] Supabase insert error:', error);
    } else {
      console.log('[contact] Saved to Supabase:', data);
    }

    // 2. Dual-write to pov_mails — awaited so we have the row's id ready to
    // mark mail_sent once the SES send below actually succeeds.
    const { data: mailData, error: mailErr } = await supabase.from('pov_mails').insert([{
      department: 'marketing',
      form_type: 'contact',
      category: 'Contact Page',
      subject: `Contact Enquiry from ${name}`,
      from_name: name,
      from_email: email,
      from_phone: contact || null,
      message: message || null,
      to_email: TO_EMAIL,
      mail_sent: false,
      extra_data: {
        ...(organization && { organization }),
        ...(designation && { designation }),
        ...(location && { location }),
      },
    }]).select().single();
    if (mailErr) {
      console.error('[contact] pov_mails write error:', mailErr);
    } else {
      console.log('[contact] Saved to pov_mails:', mailData);
    }

    // 3. Send SES email
    const fields: [string, string | undefined][] = [
      ["Name", name],
      ["Email", email],
      ["Phone", contact],
      ["Organization", organization],
      ["Designation", designation],
      ["Location", location],
      ["Message", message],
    ];

    const rows = fields
      .filter(([, v]) => v)
      .map(
        ([k, v]) =>
          `<tr>
            <td style="padding:8px 16px;font-weight:600;background:#f4f4f4;border:1px solid #ddd;white-space:nowrap">${k}</td>
            <td style="padding:8px 16px;border:1px solid #ddd;white-space:pre-line">${escapeHtml(v)}</td>
          </tr>`
      )
      .join("");

    const html = `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <div style="background:#000;padding:20px 24px">
          <h1 style="color:#fff;margin:0;font-size:18px">Design POV — New Contact Enquiry</h1>
          <p style="color:#aaa;margin:6px 0 0;font-size:13px">From the Contact page</p>
        </div>
        <div style="padding:24px">
          <table style="width:100%;border-collapse:collapse">${rows}</table>
        </div>
        <div style="padding:12px 24px;background:#f4f4f4;font-size:12px;color:#888">
          Submitted at ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
        </div>
      </div>`;

    const plainText = fields
      .filter(([, v]) => v)
      .map(([k, v]) => `${k}: ${v}`)
      .join("\n");

    await getSesClient().send(
      new SendEmailCommand({
        Source: `Design POV <${FROM_EMAIL}>`,
        Destination: { ToAddresses: [TO_EMAIL] },
        ReplyToAddresses: [email],
        Message: {
          Subject: { Data: `Contact Enquiry from ${name}`, Charset: "UTF-8" },
          Body: {
            Html: { Data: html, Charset: "UTF-8" },
            Text: { Data: plainText, Charset: "UTF-8" },
          },
        },
      })
    );

    if (mailData) {
      await supabase.from('pov_mails').update({ mail_sent: true }).eq('id', mailData.id);
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[contact] SES error:", err);
    // Never echo AWS errors to the public: they name the account and IAM user.
    return NextResponse.json({ error: "Failed to send message." }, { status: 500 });
  }
}
