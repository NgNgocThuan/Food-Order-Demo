import { useState } from 'react';
import './App.css';
import Login from './pages/Login';
import Customer from './pages/Customer';
import Restaurant from './pages/Restaurant';
import Driver from './pages/Driver';

function App() {
  const [user, setUser] = useState(null);

  if (!user) {
    return <Login setUser={setUser} />;
  }

  if (user.role === 'customer') {
    return <Customer user={user} onLogout={() => setUser(null)} />;
  }

  if (user.role === 'restaurantOwner') {
    return <Restaurant user={user} onLogout={() => setUser(null)} />;
  }

  if (user.role === 'driver') {
    return <Driver user={user} onLogout={() => setUser(null)} />;
  }

  return <div className="empty-state">Không có quyền truy cập.</div>;
}

export default App;
