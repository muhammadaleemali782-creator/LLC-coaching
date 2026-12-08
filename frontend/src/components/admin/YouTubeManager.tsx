import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { VideoLecture, VideoPlatform } from '../../types';
import { Video, Plus, Trash2, Eye, EyeOff, Play, Share2, Sparkles, Pencil, X, Check, ListVideo } from 'lucide-react';
import { Youtube } from '../SocialIcons';
import { ImageUploaderInput } from '../common/ImageUploaderInput';
import { CategoryField } from '../common/CategoryField';
import { detectPlatform, extractVideoId, extractThumbnailFromUrl, fetchMediaDetails } from '../../utils/mediaExtractor';

const PLAYLIST_PRESETS = [
  'Class 10 Board Marathon',
  'Class 12 Science & Math',
  'Tally Prime & DCA Series',
  'Spoken English Daily',
  'Grammar Foundation',
  'Quick Revision Shorts'
];

export const YouTubeManager: React.FC = () => {
  const { videos, addVideoLecture, updateVideoLecture, deleteVideoLecture, showToast, websiteSettings } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const [editingVideo, setEditingVideo] = useState<VideoLecture | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedPlaylistFilter, setSelectedPlaylistFilter] = useState<string>('all');

  const existingPlaylists = React.useMemo(() => {
    const set = new Set<string>();
    (videos || []).forEach(v => {
      if (v.playlistName && v.playlistName.trim()) set.add(v.playlistName.trim());
    });
    return Array.from(set);
  }, [videos]);

  const playlistOptions = React.useMemo(
    () => [...PLAYLIST_PRESETS, ...existingPlaylists],
    [existingPlaylists]
  );

  const [newVideo, setNewVideo] = useState<{
    title: string;
    videoUrl: string;
    platform: VideoPlatform;
    thumbnail: string;
    duration: string;
    subject: string;
    targetClass: string;
    playlistName: string;
    instructor: string;
    views: string;
  }>({
    title: '',
    videoUrl: '',
    platform: 'youtube',
    thumbnail: '',
    duration: '15:00',
    subject: 'Mathematics',
    targetClass: 'Class 10',
    playlistName: '',
    instructor: websiteSettings?.directorName || 'Aman Singh Gautam',
    views: '150 views'
  });

  const handleNewUrlChange = (url: string) => {
    const detected = detectPlatform(url);
    const autoThumb = extractThumbnailFromUrl(url, detected);

    setNewVideo(prev => ({
      ...prev,
      videoUrl: url,
      platform: detected,
      thumbnail: autoThumb || prev.thumbnail
    }));

    if (url.trim().startsWith('http')) {
      fetchMediaDetails(url).then(info => {
        setNewVideo(prev => ({
          ...prev,
          title: prev.title ? prev.title : (info.title || prev.title),
          thumbnail: info.thumbnail || prev.thumbnail
        }));
      }).catch(() => {});
    }
  };

  const handleEditUrlChange = (url: string) => {
    if (!editingVideo) return;
    const detected = detectPlatform(url);
    const autoThumb = extractThumbnailFromUrl(url, detected);

    setEditingVideo({
      ...editingVideo,
      videoUrl: url,
      youtubeUrl: url,
      platform: detected,
      thumbnail: autoThumb || editingVideo.thumbnail
    });

    if (url.trim().startsWith('http')) {
      fetchMediaDetails(url).then(info => {
        setEditingVideo(prev => {
          if (!prev) return null;
          return {
            ...prev,
            title: prev.title ? prev.title : (info.title || prev.title),
            thumbnail: info.thumbnail || prev.thumbnail
          };
        });
      }).catch(() => {});
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVideo.title || !newVideo.videoUrl) {
      showToast('Please enter video title and video link.', 'warning');
      return;
    }

    const platform = newVideo.platform || detectPlatform(newVideo.videoUrl);
    const videoId = extractVideoId(newVideo.videoUrl, platform) || 'video';
    const thumbnail = newVideo.thumbnail || extractThumbnailFromUrl(newVideo.videoUrl, platform);

    await addVideoLecture({
      title: newVideo.title,
      youtubeUrl: newVideo.videoUrl,
      videoUrl: newVideo.videoUrl,
      platform,
      videoId,
      youtubeId: videoId,
      thumbnail,
      duration: newVideo.duration,
      subject: newVideo.subject,
      targetClass: newVideo.targetClass,
      playlistName: newVideo.playlistName.trim(),
      instructor: newVideo.instructor,
      isFeatured: true,
      views: newVideo.views || '150 views'
    } as any);

    setIsAdding(false);
    setNewVideo({
      title: '',
      videoUrl: '',
      platform: 'youtube',
      thumbnail: '',
      duration: '15:00',
      subject: 'Mathematics',
      targetClass: 'Class 10',
      playlistName: '',
      instructor: websiteSettings?.directorName || 'Aman Singh Gautam',
      views: '150 views'
    });
    showToast(`${platform.toUpperCase()} video lecture published!`, 'success');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVideo) return;
    setIsSaving(true);
    try {
      const url = editingVideo.videoUrl || editingVideo.youtubeUrl || '';
      const platform = editingVideo.platform || detectPlatform(url);
      const videoId = extractVideoId(url, platform) || 'video';
      const thumbnail = editingVideo.thumbnail || extractThumbnailFromUrl(url, platform);

      await updateVideoLecture(editingVideo.id, {
        title: editingVideo.title,
        videoUrl: url,
        youtubeUrl: url,
        platform,
        targetClass: editingVideo.targetClass,
        subject: editingVideo.subject,
        playlistName: (editingVideo.playlistName || '').trim(),
        instructor: editingVideo.instructor,
        duration: editingVideo.duration,
        views: editingVideo.views || '150 views',
        videoId,
        youtubeId: videoId,
        thumbnail
      });
      setEditingVideo(null);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white">Video Lectures & Social Reels Desk</h2>
          <p className="text-xs text-slate-400">Embed lectures and viral reels directly from YouTube, Instagram, and Facebook.</p>
        </div>

        <button
          onClick={() => setIsAdding(!isAdding)}
          className="px-5 py-2.5 rounded-xl bg-[#0066FF] hover:bg-blue-600 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isAdding ? 'Cancel' : 'Add Video / Reel'}</span>
        </button>
      </div>

      {/* Edit Video Modal */}
      {editingVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-2xl shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-amber-400">
                <Pencil className="w-5 h-5" />
                <h3 className="text-base font-black uppercase tracking-wider">Edit Video Lecture</h3>
              </div>
              <button
                onClick={() => setEditingVideo(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Select Platform</label>
                  <select
                    value={editingVideo.platform || 'youtube'}
                    onChange={e => setEditingVideo({ ...editingVideo, platform: e.target.value as VideoPlatform })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
                  >
                    <option value="youtube">YouTube (Video / Shorts)</option>
                    <option value="instagram">Instagram (Reel / Post)</option>
                    <option value="facebook">Facebook (Video / Reel)</option>
                    <option value="twitter">Twitter / X (Video / Post)</option>
                    <option value="other">Other Video Link</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-slate-300 block mb-1">Video / Reel URL *</label>
                  <input
                    type="text"
                    required
                    value={editingVideo.videoUrl || editingVideo.youtubeUrl || ''}
                    onChange={e => handleEditUrlChange(e.target.value)}
                    placeholder="Paste YouTube, Instagram, Facebook, or Twitter video link..."
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
                  />
                </div>

                <div className="md:col-span-3">
                  <ImageUploaderInput
                    label="Thumbnail Image (Auto-extracted from link or Upload Custom)"
                    value={editingVideo.thumbnail || ''}
                    onChange={url => setEditingVideo({ ...editingVideo, thumbnail: url })}
                    placeholder="Auto-extracted from video link or click upload..."
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="text-xs font-bold text-slate-300 block mb-1">Lecture / Reel Title *</label>
                  <input
                    type="text"
                    required
                    value={editingVideo.title}
                    onChange={e => setEditingVideo({ ...editingVideo, title: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
                  />
                </div>

                <CategoryField
                  label="Playlist / Lecture Series (Select or Create New)"
                  value={editingVideo.playlistName || ''}
                  onChange={val => setEditingVideo({ ...editingVideo, playlistName: val })}
                  options={playlistOptions}
                  placeholder="Type new playlist name or pick existing..."
                />

                <CategoryField
                  label="Target Class / Batch"
                  required
                  value={editingVideo.targetClass}
                  onChange={val => setEditingVideo({ ...editingVideo, targetClass: val })}
                  options={['Class 1–5', 'Class 6–8', 'Class 9', 'Class 10', 'Class 11', 'Class 12', 'Computer / DCA', 'Spoken English', ...videos.map(v => v.targetClass).filter(Boolean)]}
                  showChips={false}
                />

                <CategoryField
                  label="Subject / Topic"
                  required
                  value={editingVideo.subject}
                  onChange={val => setEditingVideo({ ...editingVideo, subject: val })}
                  options={['Mathematics', 'Science', 'Physics', 'Chemistry', 'English', 'Computer / DCA', ...videos.map(v => v.subject).filter(Boolean)]}
                  showChips={false}
                />

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Instructor / Speaker</label>
                  <input
                    type="text"
                    required
                    value={editingVideo.instructor}
                    onChange={e => setEditingVideo({ ...editingVideo, instructor: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Views Count (e.g. 150 views, 1.2K)</label>
                  <input
                    type="text"
                    value={editingVideo.views || '150 views'}
                    onChange={e => setEditingVideo({ ...editingVideo, views: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingVideo(null)}
                  className="px-5 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAdding && (
        <form onSubmit={handleAdd} className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4 animate-in fade-in duration-150">
          <h3 className="text-sm font-black text-amber-400 uppercase tracking-wider">Embed Video (YouTube / Instagram / Facebook)</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Select Platform *</label>
              <select
                value={newVideo.platform}
                onChange={e => setNewVideo({ ...newVideo, platform: e.target.value as VideoPlatform })}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
              >
                <option value="youtube">YouTube (Video / Shorts)</option>
                <option value="instagram">Instagram (Reel / Post)</option>
                <option value="facebook">Facebook (Video / Reel)</option>
                <option value="twitter">Twitter / X (Video / Post)</option>
                <option value="other">Other Video Link</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="text-xs font-bold text-slate-300 block mb-1">Video / Reel URL *</label>
              <input
                type="text"
                required
                placeholder="Paste video link (YouTube, Instagram Reel, Facebook, or Twitter)..."
                value={newVideo.videoUrl}
                onChange={e => handleNewUrlChange(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
              />
            </div>

            <div className="md:col-span-3">
              <ImageUploaderInput
                label="Thumbnail Image (Auto-extracted from video link or Upload Custom)"
                value={newVideo.thumbnail}
                onChange={url => setNewVideo({ ...newVideo, thumbnail: url })}
                placeholder="Auto-extracted thumbnail image from video link or upload file..."
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Lecture / Reel Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Class 10 Trigonometry Marathon"
                value={newVideo.title}
                onChange={e => setNewVideo({ ...newVideo, title: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
              />
            </div>

            <CategoryField
              label="Target Class / Batch *"
              required
              value={newVideo.targetClass}
              onChange={val => setNewVideo({ ...newVideo, targetClass: val })}
              options={['Class 1–5', 'Class 6–8', 'Class 9', 'Class 10', 'Class 11', 'Class 12', 'Computer / DCA', 'Spoken English', ...videos.map(v => v.targetClass).filter(Boolean)]}
              placeholder="e.g. Class 10 / DCA / Spoken English"
              showChips={false}
            />

            <CategoryField
              label="Subject / Topic *"
              required
              value={newVideo.subject}
              onChange={val => setNewVideo({ ...newVideo, subject: val })}
              options={['Mathematics', 'Science', 'Physics', 'Chemistry', 'English', 'Computer / DCA', ...videos.map(v => v.subject).filter(Boolean)]}
              placeholder="e.g. Mathematics / Science / English"
              showChips={false}
            />

            <div className="md:col-span-2">
              <CategoryField
                label="Playlist / Lecture Series (Create New Playlist or Select Existing)"
                value={newVideo.playlistName}
                onChange={val => setNewVideo({ ...newVideo, playlistName: val })}
                options={playlistOptions}
                placeholder="Type a new playlist name (e.g. Class 10 Maths Unit 1) or pick below..."
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Views Count</label>
              <input
                type="text"
                placeholder="e.g. 150 views, 1.2K"
                value={newVideo.views}
                onChange={e => setNewVideo({ ...newVideo, views: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="submit"
              className="px-6 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black uppercase tracking-wider"
            >
              Publish Video
            </button>
          </div>
        </form>
      )}

      {existingPlaylists.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-slate-950/70 border border-slate-800 rounded-2xl p-3">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mr-1">
            <ListVideo className="w-3.5 h-3.5 text-amber-400" />
            <span>Playlists:</span>
          </span>
          <button
            type="button"
            onClick={() => setSelectedPlaylistFilter('all')}
            className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer transition-all ${
              selectedPlaylistFilter === 'all'
                ? 'bg-[#0066FF] text-white'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700'
            }`}
          >
            All Videos ({videos.length})
          </button>
          {existingPlaylists.map(pl => (
            <button
              key={pl}
              type="button"
              onClick={() => setSelectedPlaylistFilter(pl)}
              className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                selectedPlaylistFilter === pl
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700'
              }`}
            >
              {pl} ({videos.filter(v => (v.playlistName || '').trim() === pl).length})
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {(selectedPlaylistFilter === 'all'
          ? videos
          : videos.filter(v => (v.playlistName || '').trim() === selectedPlaylistFilter)
        ).map(v => {
          const platform = v.platform || (v.youtubeUrl && v.youtubeUrl.includes('instagram') ? 'instagram' : v.youtubeUrl && v.youtubeUrl.includes('facebook') ? 'facebook' : 'youtube');
          const cleanYtId = extractVideoId(v.videoUrl || v.youtubeUrl || v.videoId || v.youtubeId || '', 'youtube') || v.videoId || v.youtubeId || 't1a9Kmd_cS8';
          
          return (
            <div key={v.id} className="bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden flex flex-col justify-between shadow-lg">
              <div className="relative aspect-video bg-slate-900 overflow-hidden">
                {platform === 'youtube' ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${cleanYtId}?rel=0`}
                    title={v.title}
                    className="w-full h-full border-none"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="w-full h-full relative">
                    <img src={v.thumbnail} alt={v.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <span className="px-3 py-1 rounded-full bg-slate-900/90 text-white text-xs font-bold uppercase border border-slate-700">
                        {(platform || 'video').toUpperCase()} REEL
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-400 text-[10px] font-mono font-bold">
                    {v.subject} • {v.targetClass}
                  </span>
                  <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase ${
                    platform === 'instagram'
                      ? 'bg-pink-500/20 text-pink-400'
                      : platform === 'facebook'
                      ? 'bg-blue-600/20 text-blue-400'
                      : platform === 'twitter'
                      ? 'bg-sky-500/20 text-sky-400'
                      : 'bg-rose-500/20 text-rose-400'
                  }`}>
                    {platform}
                  </span>
                </div>

                <h4 className="text-xs font-black text-white line-clamp-2">{v.title}</h4>
                {v.playlistName && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                    <ListVideo className="w-3 h-3" />
                    <span>{v.playlistName}</span>
                  </span>
                )}
                
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-[10px] text-slate-400">{v.instructor}</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setEditingVideo(v)}
                      className="p-1.5 rounded-lg text-blue-400 hover:bg-blue-500/20 cursor-pointer transition-colors"
                      title="Edit Video"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteVideoLecture(v.id)}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors"
                      title="Delete Video"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
