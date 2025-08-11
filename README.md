# WorkFlow - Modern Work Management Platform

A comprehensive, real-time work management application built with React/Preact, Firebase, and Supabase. WorkFlow provides teams with powerful project management, task tracking, and collaboration tools in a modern, responsive interface.

## 🚀 Features

### Core Functionality
- **Project Management**: Create, organize, and track projects with real-time updates
- **Task Management**: Kanban-style task boards with priority levels and due dates
- **Team Collaboration**: Role-based access control and workload monitoring
- **File Management**: Secure file uploads and storage with preview capabilities
- **Calendar Integration**: Event scheduling and deadline tracking
- **Real-time Updates**: Live synchronization across all team members

### User Experience
- **Responsive Design**: Mobile-first approach with desktop optimization
- **Modern UI**: Dark theme with gradient accents and smooth animations
- **Intuitive Navigation**: Sidebar navigation with mobile bottom navigation
- **Toast Notifications**: Real-time feedback for all user actions
- **Performance Monitoring**: Built-in performance tracking and optimization

### Security & Access Control
- **Firebase Authentication**: Secure user authentication and session management
- **Role-Based Access**: Admin and member roles with appropriate permissions
- **Master Email System**: Centralized administrative control
- **OTP Verification**: Two-factor authentication for critical operations
- **Data Isolation**: Users can only access their assigned projects and tasks

## 🏗️ Architecture

### Frontend
- **Framework**: React/Preact with modern hooks
- **Styling**: Tailwind CSS with custom design system
- **State Management**: React hooks with real-time Firestore listeners
- **Routing**: Custom section-based navigation system

### Backend Services
- **Authentication**: Firebase Auth
- **Database**: Firestore (Firebase)
- **File Storage**: Supabase Storage
- **Email Service**: EmailJS for notifications and OTP

### Data Flow
```
User Action → Firebase/Firestore → Real-time Listeners → UI Updates
File Upload → Supabase Storage → Firestore Metadata → Dashboard Display
```

## 🛠️ Technology Stack

- **Frontend**: React/Preact, Tailwind CSS
- **Backend**: Firebase (Auth, Firestore), Supabase (Storage)
- **Email**: EmailJS
- **Build Tool**: Vite
- **Deployment**: Vercel, Firebase Hosting

## 📱 Screenshots

### Dashboard Overview
- Real-time project progress tracking
- Team workload visualization
- Recent activity feeds
- Quick action cards

### Project Management
- Kanban task boards
- File attachments and previews
- Team member assignment
- Progress tracking

### Mobile Experience
- Responsive design
- Touch-friendly interface
- Bottom navigation
- Optimized layouts

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- Firebase project
- Supabase project
- EmailJS account

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd flow
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   - Update Firebase configuration in `src/services/firebase.js`
   - Update Supabase configuration in `src/services/supabase.js`
   - Update EmailJS configuration in `src/services/emailjs.js`

4. **Start development server**
   ```bash
   npm run dev
   ```

### Configuration

#### Firebase Setup
1. Create a Firebase project
2. Enable Authentication and Firestore
3. Set up Firestore security rules
4. Update configuration in `src/services/firebase.js`

#### Supabase Setup
1. Create a Supabase project
2. Set up storage buckets
3. Configure storage policies
4. Update configuration in `src/services/supabase.js`

#### EmailJS Setup
1. Create EmailJS account
2. Set up email templates
3. Update service configuration in `src/services/emailjs.js`

## 🔧 Project Structure

```
flow/
├── src/
│   ├── components/
│   │   ├── dashboard/          # Dashboard components
│   │   │   ├── sections/       # Dashboard section components
│   │   │   ├── SideNav.jsx     # Left sidebar navigation
│   │   │   ├── TopNav.jsx      # Top navigation bar
│   │   │   └── BottomNav.jsx   # Mobile bottom navigation
│   │   ├── sections/           # Landing page sections
│   │   └── Toast.jsx           # Notification system
│   ├── services/               # Backend service integrations
│   │   ├── firebase.js         # Firebase configuration and functions
│   │   ├── supabase.js         # Supabase storage functions
│   │   └── emailjs.js          # Email service functions
│   ├── utils/                  # Utility functions
│   ├── styles/                 # CSS and styling
│   ├── App.jsx                 # Main application component
│   └── main.jsx                # Application entry point
├── public/                     # Static assets
├── package.json                # Dependencies and scripts
└── README.md                   # This file
```

## 🔐 Security Features

### Authentication Flow
1. **Master Email Setup**: Initial organization setup with OTP verification
2. **Admin Creation**: Admin accounts require master email OTP verification
3. **User Registration**: Invited users can register with secure links
4. **Session Management**: Secure token-based authentication

### Data Protection
- **Firestore Rules**: Row-level security and access control
- **User Isolation**: Users can only access assigned resources
- **File Security**: Secure file uploads with access validation
- **API Protection**: Authenticated endpoints and rate limiting

## 📊 Performance Features

### Real-time Updates
- **Firestore Listeners**: Live data synchronization
- **Optimistic Updates**: Immediate UI feedback
- **Efficient Queries**: Optimized database queries
- **Background Sync**: Offline support and sync

### Performance Monitoring
- **Built-in Metrics**: Performance tracking and optimization
- **Resource Usage**: Firestore usage monitoring
- **Error Tracking**: Comprehensive error handling and logging
- **Optimization Tools**: Performance analysis and recommendations

## 🚀 Deployment

### Vercel Deployment
1. Connect your GitHub repository to Vercel
2. Configure environment variables
3. Deploy automatically on push to main branch

### Firebase Hosting
1. Build the project: `npm run build`
2. Deploy to Firebase: `firebase deploy`

### Environment Variables
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_EMAILJS_PUBLIC_KEY`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit your changes: `git commit -m 'Add feature'`
4. Push to the branch: `git push origin feature-name`
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the GitHub repository
- Check the documentation in the `/docs` folder
- Review the deployment guide in `DEPLOYMENT.md`

## 🔄 Version History

### Current Version
- **v1.0.0**: Initial release with core functionality
- Real-time project and task management
- Team collaboration features
- File management system
- Responsive design and mobile support

### Roadmap
- [ ] Advanced reporting and analytics
- [ ] Integration with external tools
- [ ] Advanced notification system
- [ ] API for third-party integrations
- [ ] Mobile app development

---

**WorkFlow** - Streamlining team collaboration and project management for the modern workplace.
