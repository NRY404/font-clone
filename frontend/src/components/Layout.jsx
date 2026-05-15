import { useState, useEffect } from 'react';
import { User, LogOut, PenTool, Image, Download } from 'lucide-react';
const Layout = ({ children, currentPage, onPageChange }) => {
 const [user, setUser] = useState(null);
 useEffect(() => {
 const storedUser = localStorage.getItem('user');
 if (storedUser) {
 setUser(JSON.parse(storedUser));
 }
 }, []);
 const handleLogout = () => {
 localStorage.removeItem('token');
 localStorage.removeItem('user');
 setUser(null);
 window.location.href = '/login';
 };
 if (!user) {
 return <div className="min-h-screen">{children}</div>;
 }
 const navItems = [
 { id: 'upload', label: '手写采集', icon: PenTool },
 { id: 'generate', label: '文字生成', icon: Image },
 { id: 'download', label: '导出', icon: Download },
 ];
 return (<div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
 <header className="bg-white shadow-sm border-b border-gray-200">
 <div className="max-w-6xl mx-auto px-4 py-4">
 <div className="flex items-center justify-between">
 <div className="flex items-center space-x-3">
 <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
 <PenTool className="w-6 h-6 text-white"/>
 </div>
 <div>
 <h1 className="text-xl font-bold text-gray-800">AI手写体复刻系统</h1>
 <p className="text-sm text-gray-500">打造专属你的手写字体</p>
 </div>
 </div>
 <div className="flex items-center space-x-4">
 <div className="flex items-center space-x-2 text-gray-600">
 <User className="w-5 h-5"/>
 <span className="font-medium">{user.username}</span>
 </div>
 <button onClick={handleLogout} className="flex items-center space-x-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
 <LogOut className="w-4 h-4"/>
 <span>退出登录</span>
 </button>
 </div>
 </div>
 </div>
 </header>

 <nav className="bg-white border-b border-gray-200">
 <div className="max-w-6xl mx-auto px-4">
 <div className="flex space-x-1">
 {navItems.map((item) => {
 const Icon = item.icon;
 const isActive = currentPage === item.id;
 return (<button key={item.id} onClick={() => onPageChange(item.id)} className={`flex items-center space-x-2 px-4 py-3 font-medium transition-colors ${isActive
 ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
 : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`}>
 <Icon className="w-5 h-5"/>
 <span>{item.label}</span>
 </button>);
 })}
 </div>
 </div>
 </nav>

 <main className="max-w-6xl mx-auto px-4 py-6">
 {children}
 </main>
 </div>);
};
export default Layout;

