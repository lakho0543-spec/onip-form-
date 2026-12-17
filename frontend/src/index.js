import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

// Performance monitoring
const isDevelopment = process.env.NODE_ENV === 'development';

// Custom performance reporting
const reportPerformance = (metric) => {
  if (isDevelopment) {
    // Log in development
    console.log(`%c📊 ${metric.name}: ${metric.value}`, 
      'color: #1E3A8A; font-weight: bold; font-size: 12px;'
    );
  }

  // Send to analytics in production
  if (!isDevelopment && process.env.REACT_APP_ANALYTICS_ENABLED === 'true') {
    // Example: Send to Google Analytics or other analytics service
    // gtag('event', metric.name, { value: metric.value });
  }
};

// Get root element
const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found. Please check your HTML.');
}

// Create root with error boundary
const root = ReactDOM.createRoot(rootElement);

// Render app with strict mode
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Performance monitoring
reportWebVitals(reportPerformance);

// Service Worker registration (PWA)
if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/service-worker.js')
      .then((registration) => {
        console.log('✅ Service Worker registered:', registration);
      })
      .catch((error) => {
        console.error('❌ Service Worker registration failed:', error);
      });
  });
}

// Handle offline status
window.addEventListener('online', () => {
  console.log('📶 Application is online');
  // Refresh data or show notification
  if (window.dispatchEvent) {
    window.dispatchEvent(new CustomEvent('appOnline'));
  }
});

window.addEventListener('offline', () => {
  console.log('📶 Application is offline');
  // Show offline notification
  if (window.dispatchEvent) {
    window.dispatchEvent(new CustomEvent('appOffline'));
  }
});

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
  console.error('❌ Unhandled Promise Rejection:', event.reason);
  // Optional: Send to error tracking service
  if (!isDevelopment) {
    // SendToErrorTracking(event.reason);
  }
});

// Handle errors
window.addEventListener('error', (event) => {
  console.error('❌ Global Error:', event.error || event.message);
  // Optional: Send to error tracking service
  if (!isDevelopment) {
    // SendToErrorTracking(event.error || event.message);
  }
});

// --- Performance Monitoring ---
// Log first paint and first contentful paint
if (window.performance) {
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.name === 'first-paint') {
        console.log(`🎨 First Paint: ${entry.startTime}ms`);
      }
      if (entry.name === 'first-contentful-paint') {
        console.log(`🖼️ First Contentful Paint: ${entry.startTime}ms`);
      }
      if (entry.name === 'largest-contentful-paint') {
        console.log(`📸 Largest Contentful Paint: ${entry.startTime}ms`);
      }
    }
  });

  try {
    observer.observe({ entryTypes: ['paint', 'largest-contentful-paint'] });
  } catch (e) {
    // Some browsers may not support PerformanceObserver
  }
}

// Console branding (developer message)
console.log(
  '%c🇨🇩 ONIP RDC - Office National d\'Identification de la Population',
  'font-size: 20px; font-weight: bold; color: #1E3A8A;'
);
console.log(
  '%c🛠️ Built with React • Supabase • Love',
  'font-size: 14px; color: #64748B;'
);
console.log(
  '%c📖 Documentation: https://github.com/your-repo',
  'font-size: 12px; color: #94A3B8;'
);