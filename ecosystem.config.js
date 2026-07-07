// PM2 process manager config for PostPost.
// Usage:
//   cd backend && npm run build && npx prisma migrate deploy
//   cd frontend && npm run build
//   pm2 start ecosystem.config.js && pm2 save
//   pm2 startup            # then run the printed command to enable OS-level autostart
module.exports = {
  apps: [
    {
      name: 'postpost-api',
      cwd: './backend',
      script: 'dist/main.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '400M',
      env: {
        NODE_ENV: 'production',
        PORT: '4000',
      },
    },
    {
      name: 'postpost-web',
      cwd: './frontend',
      // Use the local Next binary so no global install is required.
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '400M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
