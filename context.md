# Work Management Application Workflow Structure

## Overview
This document outlines the workflow structure of our work management application. The application is a Single Page Application (SPA) designed for project management, task tracking, and team collaboration. We are integrating modern, secure authentication and an efficient data storage strategy to enhance performance and usability.

## Tech Stack
- **Frontend**:
  - **HTML** – For structuring the web pages.
  - **Tailwind CSS** – For styling and responsive design.
  - **JavaScript** – For client-side logic and interactivity.
    - **Framework-less SPA Implementation**:
      - Custom routing using History API
      - Direct DOM manipulation
      - Custom state management
      - Component-based architecture without frameworks
      - Event-driven updates
  - **email.js** – For sending OTPs. (User information remains stored in Firebase.)
- **Backend**:
  - **Firebase** – For backend services including:
    - **Firebase Authentication** – (User credentials are verified via Emailjs, while user profiles and additional info are stored in Firebase.)
    - **Firebase Firestore** – For real-time database services with an improved, minimalistic data model. Unnecessary entities or attributes (such as a standalone "recent Activity" field) will not be created. Instead, dynamic displays will be generated based on live event logs.
    - **Firebase Cloud Messaging (FCM)** – For push notifications.
- **Long-Term Data Storage**:
  - **Google Sheets & App Script** – For archiving historical data such as completed project logs, aggregated analytics, audit trails, and other long-term records. This ensures that only critical, operational data remains in Firebase for optimal performance.

## 1. Application Initialization
- **Project Setup**:  
  - Configure Firebase for authentication, database services, and push notifications.
  - Set up Emailjs for OTP-based, passwordless authentication.
  - Integrate Google Sheets via App Script for long-term data archiving.

## 2. User Authentication & Role Management
- **Sign-Up Process**:
  - Users can sign up using email/password.
  - Admins generate invitation links to onboard new users.
- **OTP Verification Using Emailjs**:
  - OTPs are sent through Emailjs.
  - The master email (stored in Firebase) receives the OTP for Admin account creation.
  - Upon successful OTP verification, the Admin account is created and can then invite other members.
- **Role-Based Access Control**:
  - All roles (Admin, Team Member) have similar CRUD capabilities.
  - **Special Case for Admins**: Only Admins can send invitations to new users.

## 3. Dashboard Overview
The dashboard comprises six primary sections:
1. **Work Calendar** – Displays scheduled tasks, meetings, and reminders.
2. **Kanban Board** – Visualizes task status transitions (Waiting List, In Progress, Review, Done).
3. **Project Overview** – Provides key metrics (completion percentage, overdue tasks, etc.).
4. **Team Workload Heatmap** – Visualizes individual capacity and task allocation.
5. **File Repository** – Allows file uploads and previews.
6. **Activity Feed** – Shows real-time updates without storing redundant "recent activity" fields; dynamic displays are generated from live data.

## 4. Navigation Structure & Sidebar Navigation Content

The sidebar provides quick access to the following sections. Each element is designed with specific content and functionality in mind:

### 1. Dashboard
- **Content**:
  - **Aggregated Widgets**: Quick overview of all dashboard sections
  - **Key Metrics**: Completion rates, overdue tasks, and team capacity previews
  - **Quick Navigation**: Jump to detailed sections of the dashboard
- **Purpose**: Provide immediate access to the main operational overview

### 2. Projects
- **Content**:
  - **Project Creation & Management**: Interface for creating new projects with essential details (name, description, deadlines).
  - **Task Management**: Tools to add, assign, and manage tasks within projects.
  - **Visual Overviews**: Charts and graphs summarizing project progress, completion rates, and pending tasks.
  - **Data Handling**: Only key project information is stored in Firebase; extensive reports and historical data can be archived in Google Sheets.
- **Purpose**: Centralized project oversight and streamlined task allocation.

### 3. My Work
- **Content**:
  - **Personal Task List**: Aggregated view of tasks, assignments, deadlines, and priorities specific to the logged-in user.
  - **Quick Actions**: Options to mark tasks as complete, edit task details, or quickly navigate to full task views.
- **Purpose**: To give users a personalized dashboard focused on their responsibilities without clutter.

### 4. Calendar
- **Content**:
  - **Event Scheduling**: Daily, weekly, and monthly views for tasks, meetings, and events.
  - **Interactive Scheduling**: Drag-and-drop functionality for rescheduling.
  - **Integration**: Syncing with external calendars (e.g., Google Calendar).
  - **Notification System**: Automated reminders for upcoming tasks and meetings.
- **Purpose**: To facilitate efficient time management and scheduling.

### 5. Waiting List
- **Content**:
  - **Task Backlog**: Repository for tasks or ideas that are pending further action or resources.
  - **Prioritization Tools**: Options to sort and review waiting tasks based on urgency and readiness.
- **Purpose**: To manage tasks that are not yet active, keeping the primary workspaces clear of clutter.

### 6. Team
- **Content**:
  - **Team Directory**: Lists all team members with roles, contact details, and profile management.
  - **Workload Visualizations**: Heatmaps or dashboards showing individual and team task allocations.
  - **Collaboration Tools**: Quick links for team communications and shared task views.
- **Purpose**: To provide oversight of team dynamics and individual contributions without unnecessary data duplication.

### 7. Communications
- **Content**:
  - **Integrated Chat**: Real-time messaging for one-on-one or group discussions.
  - **Discussion Threads**: Task-specific comments and project discussion areas.
  - **Notification Alerts**: Alerts for new messages, mentions, and updates.
  - **File Sharing**: Direct integration for sharing documents and media.
- **Purpose**: To centralize communication within projects and tasks, ensuring all relevant discussions are easily accessible.

### 8. Settings
- **Content**:
  - **Account Settings**: Manage personal profile, security settings, and password changes.
  - **Notification Preferences**: Customize email, push, and in-app alert settings.
  - **Application Preferences**: Adjust UI themes, layouts, and integration settings.
  - **Role & Access Management**: For Admins, tools to manage user roles and permissions, including invitation functionalities.
- **Purpose**: To allow users to tailor their experience and manage application configurations efficiently.

## 5. Task Management
- **Task Creation & Updates**:
  - Users can create and update tasks with necessary details (title, description, assignees, due dates).
  - Changes are reflected in real time via Firestore's live update mechanisms.
- **Task Completion**:
  - Marking tasks as complete triggers notifications and updates the activity feed without the need for separate "recent activity" storage.

## 6. Data Storage Improvements & Long-Term Data Strategy
- **Firebase Data Model Improvements**:
  - **Minimalistic Approach**: Only essential data is stored to optimize performance.
  - **No Redundant Attributes**: For example, rather than having a "recent Activity" attribute, live data is used to dynamically display recent actions.
- **Long-Term Data Storage with Google Sheets**:
  - **What to Archive**: Historical project logs, aggregated analytics, audit trails, long-term activity records, and completed tasks.
  - **Why**: Archiving less critical data externally ensures Firebase remains lean and high-performance, while still retaining the ability to access historical information via Google Drive folders.

## 7. Feature Rollout Phases
- **Phase 1: Core Features**
  - Focus on MVP development with task management, calendar synchronization, and basic real-time updates.
- **Phase 2: Collaboration Tools**
  - Introduce advanced team collaboration features, refined analytics, and integration of Google Sheets for long-term data.
- **Phase 3: Optimization**
  - Performance tuning, cross-device testing, and further improvements in data handling and user experience.

## 8. Technical Implementation
- **Framework-less SPA Architecture**:
  - Custom routing system using JavaScript's History API
  - Component-based structure using vanilla JavaScript classes/modules
  - State management through custom event system
  - Efficient DOM updates and event handling
  - Careful code organization and modular structure
- **Firebase Structure**:
  - Use simplified Firestore collections for projects, tasks, events, comments, and files.
  - Design collections to avoid unnecessary data duplication—rely on dynamic generation for real-time activity feeds.
- **Real-Time Features**:
  - Utilize Firestore's `onSnapshot` for live data updates.
- **External Data Storage**:
  - Use Google Sheets with App Script for archiving historical or aggregated data, ensuring that Firebase only contains the essential operational data.

## Conclusion
This updated workflow structure ensures a secure, efficient, and scalable work management application. By integrating Emailjs for OTP authentication and refining the Firebase data model, we streamline user management and real-time operations. Additionally, offloading long-term, archival data to Google Sheets guarantees that Firebase remains responsive and focused on critical tasks and interactions. Each Sidebar Navigation element is purposefully designed to provide intuitive access to the application's core functionalities, ensuring a seamless user experience.

---

Let me know if you need further adjustments or additional details!



// firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyCEUzPkkOT-dUrvEb8vwsIn8raFioy_Xa0",
  authDomain: "stockmanager-10a45.firebaseapp.com",
  databaseURL: "https://stockmanager-10a45-default-rtdb.firebaseio.com",
  projectId: "stockmanager-10a45",
  storageBucket: "stockmanager-10a45.firebasestorage.app",
  messagingSenderId: "274179688872",
  appId: "1:274179688872:web:0a6aea23237eb756a6f59d"
};

// Email.js config
Service ID: service_1ozpll9
Template ID: template_toiuqtd
Public Key: mvNWK-7Ux04ITGiS0