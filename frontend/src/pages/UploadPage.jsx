import { useState, useEffect, useRef } from 'react';
import { Upload, Trash2, Plus, RefreshCw, Play } from 'lucide-react';
import { samplesAPI, modelsAPI } from '../utils/api';

const UploadPage = () => {
  const [samples, setSamples] = useState([]);
  const [selectedChar, setSelectedChar] = useState('');
  const [uploading, setUploading] = useState(false);
  const [training, setTraining] = useState(false);
  const [showCanvas, setShowCanvas] = useState(false);
  const [message, setMessage] = useState('');
  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const [context, setContext] = useState(null);

  const CHARS_TO_TRAIN = '一二三四五六七八九十百千万人大小中日月水火山石田土金木水火土天地上下左右前后';

  useEffect(() => {
    loadSamples();
  }, []);

  useEffect(() => {
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      setContext(ctx);
    }
  }, [showCanvas]);

  const loadSamples = async () => {
    try {
      const response = await samplesAPI.getAll();
      setSamples(response.data);
    } catch (err) {
      console.error('加载样本失败:', err);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedChar) return;

    setUploading(true);
    try {
      await samplesAPI.upload(selectedChar, file);
      setMessage(`成功上传字符 "${selectedChar}"`);
      setTimeout(() => setMessage(''), 3000);
      loadSamples();
    } catch (err) {
      setMessage('上传失败，请重试');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleCanvasDraw = (e) => {
    if (!context || !isDrawingRef.current) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    context.lineTo(x, y);
    context.stroke();
  };

  const startDrawing = () => {
    if (!context) return;
    isDrawingRef.current = true;
    context.beginPath();
    
    const rect = canvasRef.current.getBoundingClientRect();
    context.moveTo(event.clientX - rect.left, event.clientY - rect.top);
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
    context?.beginPath();
  };

  const clearCanvas = () => {
    if (canvasRef.current && context) {
      context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      drawGrid();
    }
  };

  const drawGrid = () => {
    if (!canvasRef.current || !context) return;
    const canvas = canvasRef.current;
    
    context.strokeStyle = '#e5e7eb';
    context.lineWidth = 1;
    
    context.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
    
    context.beginPath();
    context.moveTo(canvas.width / 2, 10);
    context.lineTo(canvas.width / 2, canvas.height - 10);
    context.stroke();
    
    context.beginPath();
    context.moveTo(10, canvas.height / 2);
    context.lineTo(canvas.width - 10, canvas.height / 2);
    context.stroke();
  };

  const saveCanvas = async () => {
    if (!canvasRef.current || !selectedChar) return;
    
    setUploading(true);
    try {
      const canvas = canvasRef.current;
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      const file = new File([blob], `${selectedChar}.png`, { type: 'image/png' });
      
      await samplesAPI.upload(selectedChar, file);
      setMessage(`成功保存手写字符 "${selectedChar}"`);
      setTimeout(() => setMessage(''), 3000);
      loadSamples();
      clearCanvas();
      setShowCanvas(false);
    } catch (err) {
      setMessage('保存失败，请重试');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setUploading(false);
    }
  };

  const deleteSample = async (id) => {
    if (confirm('确定要删除这个样本吗？')) {
      try {
        await samplesAPI.delete(id);
        loadSamples();
      } catch (err) {
        alert('删除失败');
      }
    }
  };

  const handleTrain = async () => {
    if (samples.length < 50) {
      alert('至少需要50个样本才能训练模型');
      return;
    }

    setTraining(true);
    try {
      await modelsAPI.train();
      setMessage('模型训练已开始，请耐心等待');
      setTimeout(() => setMessage(''), 5000);
    } catch (err) {
      setMessage(err.response?.data?.detail || '训练失败');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setTraining(false);
    }
  };

  const progress = Math.min((samples.length / 50) * 100, 100);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">手写样本采集</h2>
        
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">已采集样本</span>
            <span className="text-sm font-medium text-blue-600">{samples.length}/50</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-gradient-to-r from-blue-500 to-indigo-600 h-3 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">选择要书写的字符</label>
            <select
              value={selectedChar}
              onChange={(e) => setSelectedChar(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">请选择字符</option>
              {CHARS_TO_TRAIN.split('').map(char => (
                <option key={char} value={char}>{char}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <button
              onClick={() => setShowCanvas(!showCanvas)}
              disabled={!selectedChar}
              className="flex items-center justify-center space-x-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              <span>手写输入</span>
            </button>
          </div>
        </div>

        {showCanvas && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">在下方田字格中书写 "{selectedChar}"</span>
              <div className="flex space-x-2">
                <button
                  onClick={clearCanvas}
                  className="flex items-center space-x-1 px-3 py-1 text-sm text-gray-600 hover:bg-gray-200 rounded transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>清除</span>
                </button>
                <button
                  onClick={saveCanvas}
                  disabled={uploading}
                  className="flex items-center space-x-1 px-3 py-1 text-sm bg-green-500 text-white rounded hover:bg-green-600 transition-colors disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>保存</span>
                </button>
              </div>
            </div>
            <canvas
              ref={canvasRef}
              width={200}
              height={200}
              className="border-2 border-gray-300 rounded-lg mx-auto block drawing-canvas"
              onMouseDown={startDrawing}
              onMouseMove={handleCanvasDraw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={(e) => { e.preventDefault(); startDrawing(); }}
              onTouchMove={(e) => { e.preventDefault(); handleCanvasDraw(e.touches[0]); }}
              onTouchEnd={stopDrawing}
            />
          </div>
        )}

        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">或上传图片</label>
          <div className="relative">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              disabled={!selectedChar || uploading}
              className="hidden"
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Upload className="w-8 h-8 text-gray-400" />
              <span className="text-sm text-gray-600 mt-1">点击上传图片</span>
            </label>
          </div>
        </div>

        {message && (
          <div className={`mt-4 p-3 rounded-lg text-sm ${message.includes('成功') ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
            {message}
          </div>
        )}

        <button
          onClick={handleTrain}
          disabled={training || samples.length < 50}
          className="mt-6 w-full flex items-center justify-center space-x-2 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-medium rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Play className="w-5 h-5" />
          <span>{training ? '训练中...' : '开始训练模型'}</span>
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">已采集的样本</h2>
        {samples.length === 0 ? (
          <p className="text-center text-gray-500 py-8">暂无样本，请开始采集</p>
        ) : (
          <div className="grid grid-cols-5 gap-3">
            {samples.map((sample) => (
              <div key={sample.id} className="relative group">
                <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-2xl font-bold text-gray-600 border border-gray-200">
                  {sample.character}
                </div>
                <button
                  onClick={() => deleteSample(sample.id)}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadPage;
