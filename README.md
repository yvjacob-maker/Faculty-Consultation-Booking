# Faculty-Consultation-Booking
Midterm Project in Application Development and Emerging Technologies

## Account requests

The sign-in page links to an account request form for password-reset and account-reactivation requests. Requests are stored in MySQL and reviewed by an administrator under **Account Requests**. Password reset links are single-use and expire after `PASSWORD_RESET_TOKEN_TTL_MINUTES` (60 minutes by default).

Configure SMTP as described in `.env.example`. Set `ADMIN_EMAIL` to receive new-request alerts; when it is blank, the first administrator account with a registered email address is used. User ID and registered email must match an account before an administrator can approve a request.
