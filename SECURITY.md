# Security and safety reports

## Content that could hurt someone
A wrong step in a first-aid or survival guide is a safety bug. Please open an issue with the **Content correction** template, or, if you prefer privacy, use GitHub's *Report a vulnerability* button (Security tab). Include the guide id, what is wrong, and a public source.

## Vulnerabilities in the app
Use **Security → Report a vulnerability** on GitHub (private). Please do not open a public issue for a security problem. The app has no server and keeps data on the device, so the most relevant areas are the encrypted backup, the offline messaging (`src/lib/mesh`), the update mechanism (`live` branch) and the Android build.
