let transporterPromise = null;

const getTransporter = async () => {
  if (!process.env.SMTP_HOST) return null;
  if (!transporterPromise) {
    transporterPromise = import('nodemailer')
      .then(({ default: nodemailer }) =>
        nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT) || 587,
          secure: Number(process.env.SMTP_PORT) === 465,
          auth: process.env.SMTP_USER
            ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
            : undefined,
        })
      )
      .catch((err) => {
        console.error('nodemailer is not installed. Run npm install in server/.', err.message);
        return null;
      });
  }
  return transporterPromise;
};

export const sendMail = async ({ to, subject, text, html }) => {
  const transporter = await getTransporter();
  if (!transporter) {
    console.log(`\n[mail disabled] To: ${to}\nSubject: ${subject}\n${text}\n`);
    return { delivered: false };
  }
  await transporter.sendMail({
    from: process.env.MAIL_FROM || 'Zoomify <no-reply@zoomify.app>',
    to,
    subject,
    text,
    html,
  });
  return { delivered: true };
};
