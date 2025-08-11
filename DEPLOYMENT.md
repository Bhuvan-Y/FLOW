# Deployment Configuration for Client-Side Routing

## Issue Description
The application uses client-side routing, but when users click "Join Now" from email templates, they get a "Page Not Found" error instead of the registration page.

## Root Cause
The application is a Single Page Application (SPA) that needs server-side configuration to handle routes like `/join` properly.

## Solutions by Platform

### 1. Netlify
- The `public/_redirects` file is already configured
- No additional setup needed

### 2. Vercel
- The `vercel.json` file is already configured
- No additional setup needed

### 3. Apache Server
- The `public/.htaccess` file is already configured
- Ensure mod_rewrite is enabled

### 4. Nginx
Add this to your nginx configuration:
```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

### 5. Express.js (Node.js)
```javascript
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});
```

### 6. Firebase Hosting
Create `firebase.json`:
```json
{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

## Testing the Fix

1. Build the application: `npm run build`
2. Deploy to your hosting platform
3. Test the email invitation link: `https://yourdomain.com/join?email=test@example.com`

## Expected Behavior
- Users clicking "Accept Invitation" from emails should see the registration page
- The URL should remain as `/join?email=...`
- No "Page Not Found" errors

## Troubleshooting

### Check Console Logs
The app now includes console logging to debug routing:
- Open browser console
- Look for "Current pathname:" and "Setting section to invitedUserRegistration" messages

### Verify Configuration
1. Ensure your hosting platform supports the routing configuration
2. Check that the `_redirects`, `vercel.json`, or `.htaccess` file is in the correct location
3. Verify that the build output includes these configuration files

### Common Issues
1. **File not deployed**: Ensure configuration files are in the `public/` directory
2. **Wrong file location**: Some platforms require config files in the root directory
3. **Caching**: Clear browser cache and CDN cache if applicable 