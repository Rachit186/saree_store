// PM2 = keeps the Node API running: restarts it if it crashes, and starts it again after the server reboots.
// Edit `cwd` if your username or folder is different.
module.exports = {
  apps: [{
    name: 'saree-api',
    cwd: '/home/deploy/saree-store/server',   // dotenv reads server/.env from here
    script: 'server.js',
    env: { NODE_ENV: 'production' },
    autorestart: true,
    max_memory_restart: '350M',               // restart if it ever leaks memory
    time: true,                               // timestamps in logs
  }],
};
