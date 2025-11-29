import * as ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from "./app/app";
import { CompanyProvider } from "./contexts/CompanyContext";
import '@react-monorepo/ui/styles/globals.css';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <BrowserRouter>
    <CompanyProvider>
      <App />
    </CompanyProvider>
  </BrowserRouter>
);
