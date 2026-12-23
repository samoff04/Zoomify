import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App.jsx';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3500,
          style: {
            background: '#161614',
            color: '#F6F3EC',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '999px',
            fontSize: '13px',
            padding: '10px 18px',
            boxShadow: '0 16px 40px -12px rgba(0,0,0,0.5)',
          },
          success: { iconTheme: { primary: '#FF7A4D', secondary: '#161614' } },
          error: { iconTheme: { primary: '#FF7A4D', secondary: '#161614' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
