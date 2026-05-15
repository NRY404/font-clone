import { useState, useEffect, useCallback } from 'react';
import { Sparkles, Download, Image as ImageIcon } from 'lucide-react';
import { generationAPI, modelsAPI } from '../utils/api';

const GeneratePage = () => {
  const [text, setText] = useState('');
  const [styleParams, setStyleParams] = useState({
    font_size: 48,
    line_spacing: 1.5,
    letter_spacing: 0.1,
    slant_angle: 0,
    noise_level: 0.02,
    paper_texture: true,
    ink_bleed: false,
  });
  const [generating, setGenerating] = useState(false);
  const [task, setTask] = useState(null);
  const [generatedImage, setGeneratedImage] = useState(null);
  const [hasModel, setHasModel] = useState(false);

  useEffect(() => {
    checkModel();
  }, []);

  useEffect(() => {
    if (task && task.status === 'completed') {
      setGeneratedImage(`/api/v1/generation/download/${task.id}?t=${Date.now()}`);
    }
  }, [task]);

  useEffect(() => {
    let interval = null;
    if (task && task.status === 'processing') {
      interval = setInterval(() => {
        checkTaskStatus(task.id);
      }, 2000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [task]);

  const checkModel = async () => {
    try {
      const response = await modelsAPI.getAll();
      const models = response.data;
      const completedModel = models.find(m => m.status === 'completed');
      setHasModel(!!completedModel);
    } catch (err) {
      console.error('检查模型失败:', err);
    }
  };

  const checkTaskStatus = async (taskId) => {
    try {
      const response = await generationAPI.getTask(taskId);
      setTask(response.data);
    } catch (err) {
      console.error('检查任务状态失败:', err);
    }
  };

  const handleGenerate = async () => {
    if (!text.trim()) {
      alert('请输入要生成的文字');
      return;
    }

    setGenerating(true);
    try {
      const response = await generationAPI.generate(text.trim(), styleParams);
      setTask({ id: response.data.task_id, status: 'processing' });
      setGeneratedImage(null);
    } catch (err) {
      alert(err.response?.data?.detail || '生成失败');
    } finally {
      setGenerating(false);
    }
  };

  const handleParamChange = (key, value) => {
    setStyleParams({ ...styleParams, [key]: value });
  };

  const downloadImage = () => {
    if (generatedImage) {
      const link = document.createElement('a');
      link.href = generatedImage;
      link.download = 'handwriting.png';
      link.click();
    }
  };

  if (!hasModel) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Sparkles className="w-8 h-8 text-gray-400" />
        </div>
        <h2 className="text-xl font-semibold text-gray-800 mb-2">暂无可用字体模型</h2>
        <p className="text-gray-500 mb-4">请先在「手写采集」页面上传至少50个手写样本并训练模型</p>
        <button
          onClick={() => window.location.href = '#/upload'}
          className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          去采集样本
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">文字输入</h2>
        
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">输入要生成的文字</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="在这里输入您想要转换为手写体的文字..."
            rows={6}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-medium text-gray-700">样式参数</h3>
          
          <div>
            <label className="block text-sm text-gray-600 mb-1">字体大小: {styleParams.font_size}px</label>
            <input
              type="range"
              min="24"
              max="72"
              value={styleParams.font_size}
              onChange={(e) => handleParamChange('font_size', parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">行间距: {styleParams.line_spacing}</label>
            <input
              type="range"
              min="1"
              max="2"
              step="0.1"
              value={styleParams.line_spacing}
              onChange={(e) => handleParamChange('line_spacing', parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">字间距: {styleParams.letter_spacing}</label>
            <input
              type="range"
              min="0"
              max="0.5"
              step="0.05"
              value={styleParams.letter_spacing}
              onChange={(e) => handleParamChange('letter_spacing', parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">倾斜角度: {styleParams.slant_angle}°</label>
            <input
              type="range"
              min="-15"
              max="15"
              value={styleParams.slant_angle}
              onChange={(e) => handleParamChange('slant_angle', parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">噪点水平: {Math.round(styleParams.noise_level * 100)}%</label>
            <input
              type="range"
              min="0"
              max="0.1"
              step="0.01"
              value={styleParams.noise_level}
              onChange={(e) => handleParamChange('noise_level', parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">纸张纹理</span>
            <button
              onClick={() => handleParamChange('paper_texture', !styleParams.paper_texture)}
              className={`relative w-12 h-6 rounded-full transition-colors ${styleParams.paper_texture ? 'bg-blue-500' : 'bg-gray-300'}`}
            >
              <div
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${styleParams.paper_texture ? 'translate-x-7' : 'translate-x-1'}`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">墨水洇染效果</span>
            <button
              onClick={() => handleParamChange('ink_bleed', !styleParams.ink_bleed)}
              className={`relative w-12 h-6 rounded-full transition-colors ${styleParams.ink_bleed ? 'bg-blue-500' : 'bg-gray-300'}`}
            >
              <div
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${styleParams.ink_bleed ? 'translate-x-7' : 'translate-x-1'}`}
              />
            </button>
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={generating || !text.trim()}
          className="mt-6 w-full flex items-center justify-center space-x-2 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-medium rounded-lg hover:from-blue-600 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Sparkles className="w-5 h-5" />
          <span>{generating ? '生成中...' : '生成手写体'}</span>
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">预览结果</h2>
          {generatedImage && (
            <button
              onClick={downloadImage}
              className="flex items-center space-x-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>下载</span>
            </button>
          )}
        </div>

        <div className="relative min-h-[400px] bg-gray-100 rounded-lg border border-gray-200">
          {task?.status === 'processing' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-gray-600">正在生成中...</p>
            </div>
          )}

          {task?.status === 'failed' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <Sparkles className="w-8 h-8 text-red-500" />
              </div>
              <p className="text-gray-600">生成失败，请重试</p>
            </div>
          )}

          {generatedImage && (
            <div className="p-4">
              <img
                src={generatedImage}
                alt="Generated handwriting"
                className="max-w-full max-h-[380px] mx-auto rounded-lg shadow-sm"
              />
            </div>
          )}

          {!task && !generatedImage && (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mb-4">
                <ImageIcon className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500">生成的手写体将在这里显示</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GeneratePage;
