package utils

import (
	"fmt"
	"net/smtp"
	"os"
)


func SendResetEmail(toEmail, resetToken string) error {
	smtpHost := os.Getenv("SMTP_HOST")
	smtpPort := os.Getenv("SMTP_PORT")
	smtpUser := os.Getenv("SMTP_USER")
	smtpPass := os.Getenv("SMTP_PASS")
	frontendURL := os.Getenv("FRONTEND_URL")

	if smtpHost == "" || smtpPort == "" || smtpUser == "" || smtpPass == "" || frontendURL == "" {
		return fmt.Errorf("SMTP or frontend configuration is missing in .env")
	}

	auth := smtp.PlainAuth("", smtpUser, smtpPass, smtpHost)

	resetLink := fmt.Sprintf("%s/reset-password?token=%s", frontendURL, resetToken)

	subject := "Subject: Reset Your Password - Nature's Medley\r\n"
	mime := "MIME-version: 1.0;\nContent-Type: text/html; charset=\"UTF-8\";\n\n"

	body := fmt.Sprintf(`
		<html>
		<body style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; background-color: #f9f9f9; padding: 20px;">
			<div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 40px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.05);">
				<div style="text-align: center; margin-bottom: 30px;">
					<img src="%s/logo2.png" alt="Nature's Medley" style="max-width: 150px; height: auto;">
				</div>
				<h2 style="color: #4a5d23; text-align: center; font-size: 24px; margin-bottom: 10px;">Password Reset Request</h2>
				<p style="font-size: 16px; color: #555;">Hello,</p>
				<p style="font-size: 16px; color: #555;">We received a request to reset the password for your <strong>Nature's Medley</strong> account. If you didn't make this request, you can safely ignore this email.</p>
				<p style="font-size: 16px; color: #555;">To choose a new password and regain access to your account, please click the secure button below. This link will expire in 1 hour.</p>
				<div style="text-align: center; margin: 40px 0;">
					<a href="%s" style="background-color: #4a5d23; color: white; padding: 14px 32px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px; display: inline-block;">Reset My Password</a>
				</div>
				<hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
				<p style="font-size: 13px; color: #888;">If the button doesn't work, copy and paste this link into your browser:</p>
				<p style="font-size: 13px; word-break: break-all; color: #0284c7;">%s</p>
				<br>
				<p style="font-size: 14px; color: #666; margin-top: 20px;">Warmly,<br><strong>The Nature's Medley Team</strong></p>
			</div>
		</body>
		</html>
	`, frontendURL, resetLink, resetLink)

	msg := []byte(subject + mime + body)

	
	
	err := smtp.SendMail(smtpHost+":"+smtpPort, auth, smtpUser, []string{toEmail}, msg)
	if err != nil {
		return fmt.Errorf("failed to send email: %w", err)
	}

	return nil
}
