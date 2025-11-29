import React, { useState } from 'react';
import { LogIn, User, Lock, Mail } from 'lucide-react';

interface UserLoginProps {
  onLogin: (email: string, password: string) => void;
  error?: string;
}

const UserLogin: React.FC<UserLoginProps> = ({ onLogin, error }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email && password) {
      onLogin(email, password);
    }
  };

  // Quick login buttons for demo
  const quickLogins = [
    { name: 'Chef Sarah', email: 'sarah@kitchen.com', role: 'Head Chef' },
    { name: 'Mike', email: 'mike@kitchen.com', role: 'Prep Cook' },
    { name: 'Lisa', email: 'lisa@kitchen.com', role: 'Pastry Chef' },
    { name: 'Carlos', email: 'carlos@kitchen.com', role: 'Line Cook' },
    { name: 'Ana', email: 'ana@kitchen.com', role: 'Prep Cook' },
    { name: 'David', email: 'david@kitchen.com', role: 'Sous Chef' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <User className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-800">👨‍🍳 Kitchen Login</h1>
          <p className="text-gray-600 mt-2">Sign in to access your tasks</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <div className="relative">
              <Mail className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="your@email.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Password"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            Sign In
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <p className="text-sm text-gray-600 mb-3 text-center">
            Quick Login (Demo):
          </p>
          <div className="grid grid-cols-2 gap-2">
            {quickLogins.map(user => (
              <button
                key={user.email}
                onClick={() => onLogin(user.email, 'password')}
                className="text-xs p-2 bg-gray-100 hover:bg-gray-200 rounded text-gray-700 transition-colors"
              >
                👤 {user.name}
                <div className="text-gray-500">{user.role}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserLogin;
