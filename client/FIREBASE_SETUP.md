# Firebase Setup Instructions

## 1. Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" or "Add project"
3. Enter your project name (e.g., "bus-tracker")
4. Choose whether to enable Google Analytics (optional)
5. Click "Create project"

## 2. Enable Firestore Database

1. In your Firebase project, go to "Firestore Database"
2. Click "Create database"
3. Choose "Start in test mode" (for development)
4. Select a location for your database
5. Click "Done"

## 3. Get Firebase Configuration

1. In your Firebase project, go to "Project settings" (gear icon)
2. Scroll down to "Your apps" section
3. Click "Add app" and select the web icon (</>)
4. Register your app with a nickname
5. Copy the Firebase configuration object

## 4. Set Up Environment Variables

1. Copy `firebase.env.example` to `.env` in your project root
2. Replace the placeholder values with your actual Firebase config:

```env
VITE_FIREBASE_API_KEY=your_actual_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_actual_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_actual_sender_id
VITE_FIREBASE_APP_ID=your_actual_app_id
```

## 5. Set Up Firestore Collections

Your app expects these Firestore collections:

- `buses` - Bus information
- `routes` - Route information  
- `stops` - Bus stop information
- `bus_locations` - Real-time bus location data
- `estimated_arrivals` - Estimated arrival times

## 6. Install Dependencies and Run

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

## 7. Firestore Security Rules (Optional)

For production, update your Firestore security rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow read/write access to all documents (for development)
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

## 8. Sample Data Structure

### Buses Collection
```javascript
{
  bus_number: "101",
  license_plate: "ABC-123",
  capacity: 50,
  route_id: "route_id_here",
  is_active: true,
  created_at: timestamp
}
```

### Routes Collection
```javascript
{
  route_number: "1",
  route_name: "Downtown Express",
  start_location: "Central Station",
  end_location: "Airport",
  is_active: true,
  created_at: timestamp
}
```

### Stops Collection
```javascript
{
  stop_name: "Main Street",
  latitude: 40.7128,
  longitude: -74.0060,
  stop_order: 1,
  route_id: "route_id_here",
  created_at: timestamp
}
```

### Bus Locations Collection
```javascript
{
  bus_id: "bus_id_here",
  latitude: 40.7128,
  longitude: -74.0060,
  speed: 25.5,
  heading: 180,
  timestamp: "2024-01-01T12:00:00Z",
  created_at: timestamp
}
```

### Estimated Arrivals Collection
```javascript
{
  bus_id: "bus_id_here",
  stop_id: "stop_id_here",
  estimated_time: "2024-01-01T12:05:00Z",
  actual_time: null,
  created_at: timestamp,
  updated_at: timestamp
}
```
