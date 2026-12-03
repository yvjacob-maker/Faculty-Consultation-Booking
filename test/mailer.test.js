const assert = require('node:assert/strict');
const test = require('node:test');
const nodemailer = require('nodemailer');

const originalCreateTransport = nodemailer.createTransport;
let lastMessage;
nodemailer.createTransport = () => ({
  sendMail: async (message) => {
    lastMessage = message;
    return { messageId: 'test-message' };
  }
});

const mailer = require('../src/mailer');

async function withEnvironment(values, callback) {
  const previous = {};
  for (const [key, value] of Object.entries(values)) {
    previous[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return await callback();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test.after(() => {
  nodemailer.createTransport = originalCreateTransport;
});

test('setup and reset email URLs use APP_BASE_URL', async () => {
  await withEnvironment({ APP_BASE_URL: 'https://ccsched.site/' }, () => {
    assert.equal(mailer.setupUrl('a b'), 'https://ccsched.site/setup?token=a%20b');
    assert.equal(mailer.resetPasswordUrl('a b'), 'https://ccsched.site/reset-password?token=a%20b');
  });
});

test('local setup and reset email URLs use the local APP_BASE_URL', async () => {
  await withEnvironment({ APP_BASE_URL: 'http://localhost:3000' }, () => {
    assert.equal(mailer.setupUrl('token'), 'http://localhost:3000/setup?token=token');
    assert.equal(mailer.resetPasswordUrl('token'), 'http://localhost:3000/reset-password?token=token');
  });
});

test('link generation reports missing APP_BASE_URL instead of using localhost', async () => {
  await withEnvironment({ APP_BASE_URL: undefined }, () => {
    assert.throws(() => mailer.setupUrl('token'), /APP_BASE_URL is not configured/);
    assert.throws(() => mailer.resetPasswordUrl('token'), /APP_BASE_URL is not configured/);
  });
});

test('account credentials email includes a sign-in button and plain-text fallback link', async () => {
  await withEnvironment({
    APP_BASE_URL: 'https://ccsched.site',
    SMTP_HOST: 'smtp.example.test',
    MAIL_FROM: 'CCS Consultation <admin@ccsched.site>'
  }, async () => {
    await mailer.sendCredentialsEmail({
      to: 'student@example.test',
      name: 'Student',
      username: 'student-1',
      password: 'temporary-password'
    });

    assert.match(lastMessage.text, /Sign in using the User ID and temporary password above/);
    assert.match(lastMessage.text, /Sign In & Change Password: https:\/\/ccsched\.site/);
    assert.match(lastMessage.html, /Sign in using the User ID and temporary password above/);
    assert.equal((lastMessage.html.match(/<a\b/g) || []).length, 2);
    assert.match(lastMessage.html, /<a href="https:\/\/ccsched\.site" style="[^"]*">Sign In &amp; Change Password<\/a>/);
    assert.match(lastMessage.html, /If the button doesn.t work, use this link: <a href="https:\/\/ccsched\.site" style="[^"]*">https:\/\/ccsched\.site<\/a>/);
  });
});

test('account request emails use the branded layout and escape submitted values', async () => {
  await withEnvironment({
    SMTP_HOST: 'smtp.example.test',
    MAIL_FROM: 'CCS Consultation <admin@ccsched.site>'
  }, async () => {
    await mailer.sendAccountRequestNotification({
      to: 'admin@example.test',
      username: 'student-1',
      email: 'student@example.test',
      requestType: 'other',
      reason: '<script>alert("x")</script>'
    });

    assert.match(lastMessage.html, /background:#e4eaf4/);
    assert.match(lastMessage.html, /Faculty Consultation Booking System/);
    assert.match(lastMessage.html, /&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt;/);
    assert.doesNotMatch(lastMessage.html, /<script>/);

    await mailer.sendAccountRequestDecision({
      to: 'student@example.test',
      name: '<Student>',
      username: 'student-1',
      requestType: 'account_reactivation',
      status: 'approved'
    });

    assert.match(lastMessage.html, /background:#e4eaf4/);
    assert.match(lastMessage.html, /Hello &lt;Student&gt;/);
    assert.match(lastMessage.html, /Your account has been reactivated/);
  });
});

test('password reset email includes a plain-text link instead of a button', async () => {
  await withEnvironment({
    APP_BASE_URL: 'https://ccsched.site',
    SMTP_HOST: 'smtp.example.test',
    MAIL_FROM: 'CCS Consultation <admin@ccsched.site>'
  }, async () => {
    await mailer.sendPasswordResetEmail({
      to: 'student@example.test',
      name: 'Student',
      username: 'student-1',
      token: 'reset-token',
      expiresAt: '2026-12-03T00:00:00.000Z'
    });

    assert.match(lastMessage.text, /https:\/\/ccsched\.site\/reset-password\?token=reset-token/);
    assert.match(lastMessage.text, /December 3, 2026 at 8:00 AM GMT\+8/);
    assert.match(lastMessage.html, /Use this one-time link to set a new password/);
    assert.match(lastMessage.html, /https:\/\/ccsched\.site\/reset-password\?token=reset-token/);
    assert.match(lastMessage.html, /December 3, 2026 at 8:00 AM GMT\+8/);
    assert.match(lastMessage.html, /background:#e4eaf4/);
    assert.doesNotMatch(lastMessage.html, /<a\b/);
  });
});

test('new-account setup email displays expiry in Philippine Time', async () => {
  await withEnvironment({
    APP_BASE_URL: 'https://ccsched.site',
    SMTP_HOST: 'smtp.example.test',
    MAIL_FROM: 'CCS Consultation <admin@ccsched.site>'
  }, async () => {
    await mailer.sendSetupEmail({
      to: 'student@example.test',
      name: 'Student',
      username: 'student-1',
      token: 'setup-token',
      expiresAt: '2026-12-03T00:00:00.000Z'
    });

    assert.match(lastMessage.text, /December 3, 2026 at 8:00 AM GMT\+8/);
    assert.match(lastMessage.html, /December 3, 2026 at 8:00 AM GMT\+8/);
  });
});
