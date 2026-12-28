window.WN_FIREBASE = {
  apiKey: "AIzaSyDa-iW9TBhHJdOxR-Ebeo3yfLvYbNf4Ma0",
  authDomain: "wodyan-najran.firebaseapp.com",
  projectId: "wodyan-najran",
  storageBucket: "wodyan-najran.firebasestorage.app",
  messagingSenderId: "191945507624",
  appId: "1:191945507624:web:d1a417b5f45c9c655ac61d",
};

if (!firebase.apps.length) firebase.initializeApp(window.WN_FIREBASE);
window.wnDb = firebase.firestore();
window.wnAuth = firebase.auth ? firebase.auth() : null;
window.wnStorage = null;
window.WN_ADMIN_EMAIL = "hossam@admin.com";
