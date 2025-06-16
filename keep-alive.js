// Simple keep-alive script to prevent Replit deployment from sleeping
// Run this script externally or use a service like UptimeRobot

const TARGET_URL = 'https://your-replit-app.replit.app'; // Replace with your deployed URL

function pingApp() {
  fetch(TARGET_URL)
    .then(response => {
      console.log(`${new Date().toISOString()}: Ping successful (${response.status})`);
    })
    .catch(error => {
      console.log(`${new Date().toISOString()}: Ping failed:`, error.message);
    });
}

// Ping every 5 minutes to keep the app awake
setInterval(pingApp, 5 * 60 * 1000);

console.log('Keep-alive started. Pinging every 5 minutes...');
pingApp(); // Initial ping