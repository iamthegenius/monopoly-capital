import { Resend } from 'resend';
import formidable from 'formidable';
import fs from 'fs';

export const config = {
  api: {
    bodyParser: false,
  },
};

const resend = new Resend(process.env.RESEND_API_KEY);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const form = formidable({
    multiples: true,
    keepExtensions: true,
  });

  try {
    const [fields, files] = await new Promise((resolve, reject) => {
      form.parse(req, (err, fields, files) => {
        if (err) reject(err);
        resolve([fields, files]);
      });
    });

    const body = Object.entries(fields)
      .map(([key, value]) => `<strong>${key}:</strong> ${Array.isArray(value) ? value.join(', ') : value}`)
      .join('<br>');

    const attachments = [];
    for (const fileKey in files) {
      const file = Array.isArray(files[fileKey]) ? files[fileKey][0] : files[fileKey];
      if (file && file.filepath) {
        attachments.push({
          filename: file.originalFilename || 'attachment',
          content: fs.readFileSync(file.filepath),
        });
      }
    }

    const { data, error } = await resend.emails.send({
      from: 'Monopoly Capital <onboarding@resend.dev>', // You should verify your domain in Resend
      to: ['info@themixtapemonopoly.com', 'Justin@theMixtapemonopoly.com', 'Genius@geniuselliston.com'],
      subject: `New Application: ${fields.fullName?.[0] || 'Unknown'}`,
      html: `
        <h1>New Monopoly Capital Application</h1>
        <p>A new application has been submitted through the website.</p>
        <hr>
        ${body}
      `,
      attachments: attachments,
    });

    if (error) {
      console.error('Resend Error:', error);
      return res.status(500).json({ message: 'Error sending email', error });
    }

    return res.status(200).json({ message: 'Application submitted successfully', data });
  } catch (err) {
    console.error('Submission Error:', err);
    return res.status(500).json({ message: 'Internal server error', error: err.message });
  }
}
