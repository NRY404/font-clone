import { useState, useEffect } from 'react';
import { Download, FileImage, FileText, Trash2, Calendar } from 'lucide-react';
import { generationAPI } from '../utils/api';

const DownloadPage = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const response = await generationAPI.getAllTasks();
      setTasks(response.data || []);
    } catch (err) {
      console.error('加载任务失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const downloadTask = (task) => {
    if (task.status === 'completed' && task.download_url) {
      window.open(task.download_url, '_blank');
    }
  };

  const deleteTask = async (id) => {
    if (confirm('确定要删除这个任务吗？')) {
      try {
        await generationAPI.deleteTask(id);
        loadTasks();
      } catch (err) {
        alert('删除失败');
      }
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN');
  };

  const getStatusText = (status) => {
    const statusMap = {
      pending: '待处理',
      processing: '处理中',
      completed: '已完成',
      failed: '失败',
    };
    return statusMap[status] || status;
  };

  const getStatusColor = (status) => {
    const colorMap = {
      pending: 'bg-yellow-100 text-yellow-800',
      processing: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800',
    };
    return colorMap[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-gray-800">历史记录</h2>
        <button
          onClick={loadTasks}
          className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>刷新</span>
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileImage className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-gray-500">暂无生成记录</p>
          <button
            onClick={() => window.location.href = '#/generate'}
            className="mt-4 px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            去生成
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                  <FileImage className="w-6 h-6 text-gray-500" />
                </div>
                <div>
                  <p className="font-medium text-gray-800 line-clamp-1 max-w-xs">
                    {task.text.length > 30 ? task.text.substring(0, 30) + '...' : task.text}
                  </p>
                  <div className="flex items-center space-x-4 mt-1">
                    <span className="flex items-center space-x-1 text-sm text-gray-500">
                      <Calendar className="w-3 h-3" />
                      <span>{formatDate(task.created_at)}</span>
                    </span>
                    <span className={`px-2 py-0.5 text-xs rounded-full ${getStatusColor(task.status)}`}>
                      {getStatusText(task.status)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {task.status === 'completed' && task.download_url && (
                  <button
                    onClick={() => downloadTask(task)}
                    className="flex items-center space-x-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>下载</span>
                  </button>
                )}
                <button
                  onClick={() => deleteTask(task.id)}
                  className="flex items-center space-x-1 px-4 py-2 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DownloadPage;
