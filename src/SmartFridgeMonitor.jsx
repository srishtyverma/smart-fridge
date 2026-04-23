import React, { useState, useEffect } from 'react';
import { AlertCircle, Thermometer, Droplets, Clock, Plus, Trash2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const SmartFridgeMonitor = () => {
  const [vegetables, setVegetables] = useState([]);
  const [newVeggie, setNewVeggie] = useState('');
  const [temperature, setTemperature] = useState(12);
  const [humidity, setHumidity] = useState(50);
  const [doorStatus, setDoorStatus] = useState(0);
  const [tempData, setTempData] = useState([]);
  const [humidityData, setHumidityData] = useState([]);
  const [channelId, setChannelId] = useState('');
  const [readApiKey, setReadApiKey] = useState('');
  const [isConfigured, setIsConfigured] = useState(false);

  // Spoilage thresholds for common vegetables (in hours)
  const veggieThresholds = {
    default: { safe: 168, warning: 336 }, // 7 days safe, 14 days warning
    leafy: { safe: 72, warning: 120 }, // Lettuce, spinach: 3 days safe, 5 days warning
    tomato: { safe: 120, warning: 0.016 },
    cucumber: { safe: 120, warning: 168 },
    carrot: { safe: 240, warning: 480 },
    potato: { safe: 480, warning: 720 },
    onion: { safe: 480, warning: 720 },
    bell_pepper: { safe: 120, warning: 240 },
  };

  const getVeggieCategory = (name) => {
    const lower = name.toLowerCase();
    if (lower.includes('lettuce') || lower.includes('spinach') || lower.includes('kale')) return 'leafy';
    if (lower.includes('tomato')) return 'tomato';
    if (lower.includes('cucumber')) return 'cucumber';
    if (lower.includes('carrot')) return 'carrot';
    if (lower.includes('potato')) return 'potato';
    if (lower.includes('onion')) return 'onion';
    if (lower.includes('pepper') || lower.includes('capsicum')) return 'bell_pepper';
    return 'default';
  };

  const fetchThingSpeakData = async () => {
    if (!channelId || !readApiKey) return;

    try {
      const response = await fetch(
        `https://api.thingspeak.com/channels/${channelId}/feeds.json?api_key=${readApiKey}&results=20`
      );
      const data = await response.json();
      
      if (data.feeds && data.feeds.length > 0) {
        const latestFeed = data.feeds[data.feeds.length - 1];
        
        // Update current values (field1: temp, field2: humidity, field3: door)
        const temp = parseFloat(latestFeed.field1) || 12;
        const hum = parseFloat(latestFeed.field2) || 50;
        const door = parseInt(latestFeed.field3) || 0;
        
        setTemperature(temp);
        setHumidity(hum);
        setDoorStatus(door);

        // Prepare chart data
        const chartData = data.feeds.map((feed, index) => ({
          time: index + 1,
          temperature: parseFloat(feed.field1) || 12,
          humidity: parseFloat(feed.field2) || 50,
        }));

        setTempData(chartData);
        setHumidityData(chartData);
      }
    } catch (error) {
      console.error('Error fetching ThingSpeak data:', error);
    }
  };

  useEffect(() => {
    if (isConfigured) {
      fetchThingSpeakData();
      const interval = setInterval(fetchThingSpeakData, 15000); // Update every 15 seconds
      return () => clearInterval(interval);
    }
  }, [isConfigured, channelId, readApiKey]);

  const addVegetable = () => {
    if (newVeggie.trim()) {
      setVegetables([...vegetables, {
        id: Date.now(),
        name: newVeggie.trim(),
        addedTime: Date.now(),
      }]);
      setNewVeggie('');
    }
  };

  const removeVegetable = (id) => {
    setVegetables(vegetables.filter(v => v.id !== id));
  };

  const getSpoilageStatus = (veggie) => {
    const hoursStored = (Date.now() - veggie.addedTime) / (1000 * 60 * 60);
    const category = getVeggieCategory(veggie.name);
    const threshold = veggieThresholds[category];

    // Temperature check (ideal: 1-4°C, acceptable: up to 10°C)
    const tempFactor = temperature > 10 ? 1.5 : temperature > 7 ? 1.2 : 1;
    
    // Humidity check (ideal: 85-95%, acceptable: 50-95%)
    const humidityFactor = humidity < 50 || humidity > 95 ? 1.3 : humidity < 70 ? 1.1 : 1;

    const adjustedHours = hoursStored * tempFactor * humidityFactor;

    if (adjustedHours >= threshold.warning) {
      return { status: 'spoiled', color: 'bg-red-100 border-red-500', textColor: 'text-red-800', label: 'Spoilage Alert' };
    } else if (adjustedHours >= threshold.safe) {
      return { status: 'warning', color: 'bg-yellow-100 border-yellow-500', textColor: 'text-yellow-800', label: 'Mild Spoilage Alert' };
    } else {
      return { status: 'safe', color: 'bg-green-100 border-green-500', textColor: 'text-green-800', label: 'Safe' };
    }
  };

  const formatTime = (timestamp) => {
    const hours = Math.floor((Date.now() - timestamp) / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    
    if (days > 0) {
      return `${days}d ${remainingHours}h`;
    }
    return `${hours}h`;
  };

  if (!isConfigured) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
        <div className="max-w-md mx-auto bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-6">Smart Fridge Setup</h1>
          <p className="text-gray-600 mb-4">Enter your ThingSpeak credentials to get started:</p>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Channel ID
              </label>
              <input
                type="text"
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
                placeholder="e.g., 1234567"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Read API Key
              </label>
              <input
                type="text"
                value={readApiKey}
                onChange={(e) => setReadApiKey(e.target.value)}
                placeholder="e.g., ABCDEFGHIJKLMNOP"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-gray-700">
              <p className="font-semibold mb-2">ThingSpeak Field Configuration:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Field 1: Temperature (°C)</li>
                <li>Field 2: Humidity (%)</li>
                <li>Field 3: Door Status (0=Closed, 1=Open)</li>
              </ul>
            </div>

            <button
              onClick={() => setIsConfigured(true)}
              disabled={!channelId || !readApiKey}
              className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed font-semibold transition"
            >
              Start Monitoring
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-800 mb-8 flex items-center gap-3">
          <Thermometer className="text-blue-600" size={40} />
          Smart Fridge Monitor
        </h1>

        {/* Environmental Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm font-medium">Temperature</p>
                <p className="text-3xl font-bold text-blue-600">{temperature.toFixed(1)}°C</p>
                <p className="text-xs text-gray-400 mt-1">Ideal: 1-4°C</p>
              </div>
              <Thermometer className="text-blue-500" size={48} />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm font-medium">Humidity</p>
                <p className="text-3xl font-bold text-teal-600">{humidity.toFixed(1)}%</p>
                <p className="text-xs text-gray-400 mt-1">Ideal: 85-95%</p>
              </div>
              <Droplets className="text-teal-500" size={48} />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm font-medium">Door Status</p>
                <p className="text-3xl font-bold" style={{ color: doorStatus === 0 ? '#10b981' : '#ef4444' }}>
                  {doorStatus === 0 ? 'Closed' : 'Open'}
                </p>
                <p className="text-xs text-gray-400 mt-1">Reed Switch</p>
              </div>
              <div className={`w-16 h-16 rounded-full flex items-center justify-center ${doorStatus === 0 ? 'bg-green-100' : 'bg-red-100'}`}>
                <div className={`w-10 h-10 rounded-full ${doorStatus === 0 ? 'bg-green-500' : 'bg-red-500'}`}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Temperature History</h2>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={tempData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" label={{ value: 'Reading #', position: 'insideBottom', offset: -5 }} />
                <YAxis label={{ value: '°C', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="temperature" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Humidity History</h2>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={humidityData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" label={{ value: 'Reading #', position: 'insideBottom', offset: -5 }} />
                <YAxis label={{ value: '%', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="humidity" stroke="#14b8a6" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Vegetable Management */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Add Vegetables</h2>
          <div className="flex gap-3">
            <input
              type="text"
              value={newVeggie}
              onChange={(e) => setNewVeggie(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addVegetable()}
              placeholder="Enter vegetable name (e.g., Tomato, Lettuce, Carrot)"
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button
              onClick={addVegetable}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition flex items-center gap-2 font-semibold"
            >
              <Plus size={20} />
              Add
            </button>
          </div>
        </div>

        {/* Vegetable List */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Stored Vegetables</h2>
          {vegetables.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No vegetables stored. Add some above!</p>
          ) : (
            <div className="space-y-3">
              {vegetables.map((veggie) => {
                const status = getSpoilageStatus(veggie);
                return (
                  <div
                    key={veggie.id}
                    className={`border-l-4 ${status.color} rounded-lg p-4 flex items-center justify-between transition-all hover:shadow-md`}
                  >
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg text-gray-800">{veggie.name}</h3>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                        <span className="flex items-center gap-1">
                          <Clock size={16} />
                          Stored: {formatTime(veggie.addedTime)}
                        </span>
                        <span className={`font-semibold ${status.textColor}`}>
                          {status.label}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => removeVegetable(veggie.id)}
                      className="text-red-500 hover:text-red-700 transition p-2 rounded-full hover:bg-red-50"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SmartFridgeMonitor;