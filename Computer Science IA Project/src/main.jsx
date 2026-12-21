import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

//Connects React application to the root HTML element so it can display on the web page.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
//route to app!
//Strict mode is for me so bugs are caught faster...