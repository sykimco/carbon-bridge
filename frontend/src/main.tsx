import React from 'react';
import ReactDOM from 'react-dom/client';
// 화면별 CSS가 공통 CSS를 덮어쓸 수 있도록 App보다 먼저 불러온다.
import './styles/variables.css';
import './styles/global.css';
import './styles/utilities.css';

import App from './app/App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
