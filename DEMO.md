# VeriSafe — 2-minute demo

**Setup:** Run `npm run dev`. Open two browser windows side by side: **Phone** at `/app/report` (narrow window) and **Console** at `/console/queue`. They share data and update each other live.

When the Report screen asks for location access, click **Block** so the pin starts at campus center.

## 0. Reset (before you start)
1. Open `/` and click **Reset demo data**. This puts the Suspicious Person cluster (CSR-0008, CSR-0009) back inside the 30-minute window.
2. Reload both windows.

## 1. Incident Reporting (Hermosada), Phone
1. On **Report**, click **Submit report** with the form empty. Inline errors appear, and focus goes to Category.
2. Choose **Suspicious Person**. Description: `Man in a dark hoodie opening bags in the main lobby.` Leave the pin at campus center.
3. Point out the **Report anonymously** switch and its helper text. Leave it off.
4. Click **Submit report**. CSR-0010 shows **Pending Review**: "Others reported something similar nearby, so it's been prioritized."
5. Click **View report** to show the timeline: Submitted → Pending Review.

## 2. Review & Verification (Cedeño), Console
1. On **Review Queue**, CSR-0008, CSR-0009 and CSR-0010 are now Pending Review, each with 2 corroborations. Point out "Anonymous reporter" on CSR-0009.
2. Open **CSR-0010**. The map shows the 100 m radius and the two corroborating pins, and the list below it shows distance and time gap.
3. Click **Confirm**. Choose priority **Critical**, tick **Officer Ramon Villanueva**, then click **Confirm report**.
4. At the "Critical incident. Create a campus alert?" prompt, click **Create alert**.

## 3. Alerts & Notifications (Luyao), Console → Phone
1. Drag the **Radius** slider and watch the recipient count and map circle change. Set it back to 200 m.
2. Type a message, e.g. `Security is responding. Keep your belongings with you and avoid the main lobby.`
3. Click **Dispatch alert**, check the summary, then click **Dispatch**. The delivery summary shows 1 failed delivery: Joshua Tan, who has no registered device.
4. **Phone:** the Critical alert dialog appears. Click **Acknowledge** to open the alert.
5. **Phone → Inbox:** "CSR-0010 confirmed" is unread. Tap it to open the report, whose timeline now ends in Confirmed.
6. **Phone → Map:** confirmed incidents and the active alert circles.

## If there's time
- **Console → Assignments:** change CSR-0010 to **En Route**.
- **Console → Review Queue:** open **CSR-0003**, click **Dismiss**, choose **Other** (a note is required), and dismiss it. On the phone, the Inbox shows the reason.
