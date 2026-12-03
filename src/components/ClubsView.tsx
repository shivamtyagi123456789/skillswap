import React, { useState, useEffect, useCallback } from 'react';
import { UserProfile } from '../types';
import {
  Search,
  Users,
  GraduationCap,
  Crown,
  Megaphone,
  ArrowLeft,
  Trash2,
  X,
  Check,
  ShieldCheck,
  BadgeCheck,
  UserPlus,
  Clock,
  ExternalLink,
  Landmark,
} from 'lucide-react';

interface ClubPerson {
  id: string;
  name: string;
  email: string;
  avatar: string;
}

interface ClubSummary {
  id: string;
  name: string;
  kind: 'club' | 'society';
  coordinators: string;
  claimed: boolean;
  claimedBy: ClubPerson | null;
  memberCount: number;
  joined: boolean;
  myRole: 'president' | 'vp' | null;
}

interface ClubPostItem {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  authorId: string;
  authorName: string;
  authorRole: 'president' | 'vp' | null;
}

interface ClubDetail extends ClubSummary {
  president: ClubPerson | null;
  vps: ClubPerson[];
  posts: ClubPostItem[];
  myClaim: { id: string; status: string } | null;
}

interface AdminClaim {
  id: string;
  clubId: string;
  clubName: string;
  clubCoordinators: string;
  claimant: ClubPerson | null;
  enrollment: string;
  phone: string;
  proofUrl: string;
  coordinatorName: string;
  note: string;
  createdAt: string;
}

const AVATAR_COLORS = [
  'bg-teal-600',
  'bg-sky-600',
  'bg-indigo-600',
  'bg-rose-600',
  'bg-amber-600',
  'bg-emerald-600',
  'bg-violet-600',
  'bg-cyan-600',
  'bg-orange-600',
  'bg-fuchsia-600',
];

function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function clubInitials(name: string): string {
  const words = name.replace(/[()]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'C';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) +
    ' • ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

async function clubApi(path: string, options: RequestInit = {}): Promise<any> {
  const token = localStorage.getItem('skillswap_auth_token');
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || 'Something went wrong. Try again.');
  }
  return data;
}

interface ClubsViewProps {
  currentUser: UserProfile;
}

export const ClubsView: React.FC<ClubsViewProps> = ({ currentUser }) => {
  const [clubs, setClubs] = useState<ClubSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'club' | 'society' | 'mine'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ClubDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [claims, setClaims] = useState<AdminClaim[] | null>(null);
  const [actionMsg, setActionMsg] = useState('');

  const loadClubs = useCallback(async () => {
    try {
      const data = await clubApi('/api/clubs');
      if (data?.success) setClubs(data.clubs);
    } catch (e: any) {
      setError(e.message || 'Could not load clubs.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadClaims = useCallback(async () => {
    try {
      const data = await clubApi('/api/admin/claims');
      if (data?.success) setClaims(data.claims);
    } catch {
      setClaims(null);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    try {
      const data = await clubApi(`/api/clubs/${id}`);
      if (data?.success) setDetail(data.club);
    } catch (e: any) {
      setError(e.message || 'Could not load the club.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClubs();
    loadClaims();
  }, [loadClubs, loadClaims]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
    else setDetail(null);
  }, [selectedId, loadDetail]);

  const flash = (msg: string) => {
    setActionMsg(msg);
    setTimeout(() => setActionMsg(''), 3500);
  };

  const handleJoinToggle = async (club: ClubSummary) => {
    try {
      await clubApi(`/api/clubs/${club.id}/${club.joined ? 'leave' : 'join'}`, { method: 'POST' });
      await loadClubs();
      if (selectedId === club.id) await loadDetail(club.id);
    } catch (e: any) {
      flash(e.message);
    }
  };

  const filtered = clubs.filter((c) => {
    if (filter === 'club' && c.kind !== 'club') return false;
    if (filter === 'society' && c.kind !== 'society') return false;
    if (filter === 'mine' && !c.joined && !c.myRole) return false;
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.coordinators.toLowerCase().includes(q)
    );
  });

  const chips: Array<{ key: typeof filter; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'club', label: 'Clubs' },
    { key: 'society', label: 'Societies' },
    { key: 'mine', label: 'My Clubs' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center shadow-xs">
              <Landmark className="w-5 h-5" />
            </span>
            Clubs &amp; Societies
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            Official MITS communities — join a club, follow its announcements. Only verified
            Presidents &amp; their VPs can post.
          </p>
        </div>
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {clubs.length} communities • {clubs.filter((c) => c.claimed).length} verified
        </div>
      </div>

      {actionMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/30 text-teal-700 dark:text-teal-300 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4" /> {actionMsg}
        </div>
      )}
      {error && (
        <div className="px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Admin: pending club claims */}
      {claims !== null && !selectedId && (
        <div className="bg-white dark:bg-[#0c1524] border border-amber-200 dark:border-amber-500/30 rounded-2xl p-5 shadow-2xs">
          <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-500" />
            Club Claims — Admin Review
            <span className="ml-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
              {claims.length} pending
            </span>
          </h2>
          {claims.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5">
              No pending claims. New President claims will appear here for verification.
            </p>
          ) : (
            <div className="mt-3.5 space-y-3">
              {claims.map((claim) => (
                <div
                  key={claim.id}
                  className="border border-slate-200 dark:border-white/10 rounded-xl p-4 flex flex-col md:flex-row md:items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{claim.clubName}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Claimant: <span className="font-semibold text-slate-700 dark:text-slate-200">{claim.claimant?.name}</span>
                      {' '}({claim.claimant?.email}) • Enroll: {claim.enrollment} • {claim.phone}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Coordinator named: {claim.coordinatorName} • Official: {claim.clubCoordinators}
                    </div>
                    {claim.note && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 italic">“{claim.note}”</div>
                    )}
                    {claim.proofUrl && (
                      <a
                        href={claim.proofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline mt-0.5"
                      >
                        View proof <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await clubApi(`/api/admin/claims/${claim.id}/approve`, { method: 'POST' });
                          flash(`${claim.claimant?.name} is now President of ${claim.clubName}.`);
                          loadClaims();
                          loadClubs();
                        } catch (e: any) {
                          flash(e.message);
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer transition-colors"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await clubApi(`/api/admin/claims/${claim.id}/reject`, { method: 'POST' });
                          flash('Claim rejected.');
                          loadClaims();
                        } catch (e: any) {
                          flash(e.message);
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-slate-600 dark:text-slate-300 hover:text-rose-600 text-xs font-bold cursor-pointer transition-colors"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedId ? (
        <ClubDetailView
          detail={detail}
          loading={detailLoading}
          currentUser={currentUser}
          onBack={() => setSelectedId(null)}
          onJoinToggle={handleJoinToggle}
          onRefresh={() => selectedId && loadDetail(selectedId)}
          flash={flash}
        />
      ) : (
        <>
          {/* Search + filters */}
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search clubs, societies, faculty coordinators..."
                className="w-full pl-10 pr-9 py-2.5 bg-white dark:bg-[#0c1524] border border-slate-200 dark:border-white/10 rounded-full text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {chips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setFilter(chip.key)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer transition-all ${
                    filter === chip.key
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'bg-white dark:bg-[#0c1524] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-teal-500/50'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Directory grid */}
          {loading ? (
            <div className="text-center py-16 text-sm text-slate-400 font-semibold">Loading clubs…</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-sm text-slate-400 font-semibold">
              No clubs match your search.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((club) => (
                <div
                  key={club.id}
                  onClick={() => setSelectedId(club.id)}
                  className="group bg-white dark:bg-[#0c1524] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 cursor-pointer hover:border-teal-500/50 hover:shadow-md transition-all flex flex-col"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-12 h-12 rounded-2xl ${avatarColor(club.name)} text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs`}
                    >
                      {clubInitials(club.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                        {club.name}
                      </h3>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          club.kind === 'society'
                            ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                            : 'bg-teal-50 dark:bg-teal-500/10 text-teal-700 dark:text-teal-300'
                        }`}
                      >
                        {club.kind === 'society' ? 'Professional Society' : 'Student Club'}
                      </span>
                    </div>
                    {club.myRole === 'president' && (
                      <span title="You are the President">
                        <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                      </span>
                    )}
                    {club.myRole === 'vp' && (
                      <span title="You are a Vice President">
                        <BadgeCheck className="w-4 h-4 text-sky-500 shrink-0" />
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                    <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{club.coordinators}</span>
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-3.5 border-t border-slate-100 dark:border-white/5">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> {club.memberCount}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full ${
                          club.claimed
                            ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                            : 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-300'
                        }`}
                      >
                        {club.claimed ? 'Claimed' : 'Unclaimed'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleJoinToggle(club);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                        club.joined
                          ? 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                          : 'bg-teal-600 hover:bg-teal-500 text-white'
                      }`}
                    >
                      {club.joined ? 'Joined' : 'Join'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Club detail — community page with announcements, claim flow and VP manager
// ---------------------------------------------------------------------------
interface ClubDetailViewProps {
  detail: ClubDetail | null;
  loading: boolean;
  currentUser: UserProfile;
  onBack: () => void;
  onJoinToggle: (club: ClubSummary) => void;
  onRefresh: () => void;
  flash: (msg: string) => void;
}

const ClubDetailView: React.FC<ClubDetailViewProps> = ({
  detail,
  loading,
  currentUser,
  onBack,
  onJoinToggle,
  onRefresh,
  flash,
}) => {
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [claimForm, setClaimForm] = useState({ enrollment: '', phone: '', proofUrl: '', coordinatorName: '', note: '' });
  const [claimBusy, setClaimBusy] = useState(false);
  const [postForm, setPostForm] = useState({ title: '', body: '' });
  const [postBusy, setPostBusy] = useState(false);
  const [vpEmail, setVpEmail] = useState('');
  const [vpBusy, setVpBusy] = useState(false);

  if (loading || !detail) {
    return (
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-teal-600 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> All Clubs
        </button>
        <div className="text-center py-16 text-sm text-slate-400 font-semibold">Loading club…</div>
      </div>
    );
  }

  const canPost = detail.myRole === 'president' || detail.myRole === 'vp';
  const isPresident = detail.myRole === 'president';

  const submitClaim = async () => {
    setClaimBusy(true);
    try {
      await clubApi(`/api/clubs/${detail.id}/claim`, {
        method: 'POST',
        body: JSON.stringify(claimForm),
      });
      flash('Claim submitted! An admin will verify and approve it.');
      setShowClaimForm(false);
      onRefresh();
    } catch (e: any) {
      flash(e.message);
    } finally {
      setClaimBusy(false);
    }
  };

  const submitPost = async () => {
    if (!postForm.body.trim()) return;
    setPostBusy(true);
    try {
      await clubApi(`/api/clubs/${detail.id}/posts`, {
        method: 'POST',
        body: JSON.stringify(postForm),
      });
      setPostForm({ title: '', body: '' });
      flash('Announcement published.');
      onRefresh();
    } catch (e: any) {
      flash(e.message);
    } finally {
      setPostBusy(false);
    }
  };

  const addVp = async () => {
    if (!vpEmail.trim()) return;
    setVpBusy(true);
    try {
      const data = await clubApi(`/api/clubs/${detail.id}/vps`, {
        method: 'POST',
        body: JSON.stringify({ email: vpEmail.trim() }),
      });
      flash(`${data.vp?.name || vpEmail} is now a Vice President.`);
      setVpEmail('');
      onRefresh();
    } catch (e: any) {
      flash(e.message);
    } finally {
      setVpBusy(false);
    }
  };

  const removeVp = async (userId: string, name: string) => {
    try {
      await clubApi(`/api/clubs/${detail.id}/vps/${userId}`, { method: 'DELETE' });
      flash(`${name} removed from Vice Presidents.`);
      onRefresh();
    } catch (e: any) {
      flash(e.message);
    }
  };

  const deletePost = async (postId: string) => {
    try {
      await clubApi(`/api/clubs/${detail.id}/posts/${postId}`, { method: 'DELETE' });
      flash('Announcement deleted.');
      onRefresh();
    } catch (e: any) {
      flash(e.message);
    }
  };

  const inputCls =
    'w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all';

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-teal-600 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> All Clubs
      </button>

      {/* Club header */}
      <div className="bg-white dark:bg-[#0c1524] border border-slate-200/80 dark:border-white/10 rounded-2xl p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div
            className={`w-16 h-16 rounded-3xl ${avatarColor(detail.name)} text-white flex items-center justify-center text-lg font-black shrink-0 shadow-xs`}
          >
            {clubInitials(detail.name)}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-black text-slate-900 dark:text-white leading-tight">{detail.name}</h2>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  detail.kind === 'society'
                    ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                    : 'bg-teal-50 dark:bg-teal-500/10 text-teal-700 dark:text-teal-300'
                }`}
              >
                {detail.kind === 'society' ? 'Professional Society' : 'Student Club'}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  detail.claimed
                    ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                    : 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-300'
                }`}
              >
                {detail.claimed ? 'Verified ownership' : 'Unclaimed'}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <Users className="w-3.5 h-3.5" /> {detail.memberCount} members
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-2.5 text-xs text-slate-500 dark:text-slate-400">
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Faculty Coordinator: <span className="font-semibold text-slate-700 dark:text-slate-200">{detail.coordinators}</span></span>
            </div>
            {detail.president && (
              <div className="flex items-center gap-1.5 mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                <span>President: <span className="font-semibold text-slate-700 dark:text-slate-200">{detail.president.name}</span></span>
              </div>
            )}
            {detail.vps.length > 0 && (
              <div className="flex items-center gap-1.5 mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                <BadgeCheck className="w-4 h-4 text-sky-500 shrink-0" />
                <span>Vice Presidents: <span className="font-semibold text-slate-700 dark:text-slate-200">{detail.vps.map((v) => v.name).join(', ')}</span></span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onJoinToggle(detail)}
            className={`px-5 py-2.5 rounded-full text-xs font-bold cursor-pointer transition-colors shrink-0 ${
              detail.joined
                ? 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                : 'bg-teal-600 hover:bg-teal-500 text-white'
            }`}
          >
            {detail.joined ? 'Joined ✓' : 'Join Club'}
          </button>
        </div>

        {/* Claim this club */}
        {!detail.claimed && !detail.myClaim && (
          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-white/5">
            {!showClaimForm ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Are you this club's President? Claim ownership to post announcements. Claims are
                  verified by the site admin against the official coordinator list.
                </p>
                <button
                  type="button"
                  onClick={() => setShowClaimForm(true)}
                  className="px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-white text-xs font-bold cursor-pointer transition-colors shrink-0"
                >
                  Claim this club
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white">Claim as President</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    className={inputCls}
                    placeholder="Enrollment number *"
                    value={claimForm.enrollment}
                    onChange={(e) => setClaimForm({ ...claimForm, enrollment: e.target.value })}
                  />
                  <input
                    className={inputCls}
                    placeholder="Phone number *"
                    value={claimForm.phone}
                    onChange={(e) => setClaimForm({ ...claimForm, phone: e.target.value })}
                  />
                  <input
                    className={inputCls}
                    placeholder="Faculty coordinator name *"
                    value={claimForm.coordinatorName}
                    onChange={(e) => setClaimForm({ ...claimForm, coordinatorName: e.target.value })}
                  />
                  <input
                    className={inputCls}
                    placeholder="Proof link (club page / appointment letter)"
                    value={claimForm.proofUrl}
                    onChange={(e) => setClaimForm({ ...claimForm, proofUrl: e.target.value })}
                  />
                </div>
                <textarea
                  className={inputCls}
                  rows={2}
                  placeholder="Anything the admin should know (optional)"
                  value={claimForm.note}
                  onChange={(e) => setClaimForm({ ...claimForm, note: e.target.value })}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={claimBusy}
                    onClick={submitClaim}
                    className="px-4 py-2 rounded-full bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    {claimBusy ? 'Submitting…' : 'Submit claim'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowClaimForm(false)}
                    className="px-4 py-2 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
        {!detail.claimed && detail.myClaim && (
          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-white/5 flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-300">
            <Clock className="w-4 h-4" /> Your claim is under review — an admin will verify it soon.
          </div>
        )}

        {/* VP manager (President only) */}
        {isPresident && (
          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-white/5">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-teal-500" /> Manage Vice Presidents
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              VPs can also post announcements in this club. Add them by their registered SkillSwap email.
            </p>
            <div className="flex items-center gap-2 mt-3">
              <input
                className={inputCls}
                placeholder="VP's registered email"
                value={vpEmail}
                onChange={(e) => setVpEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addVp()}
              />
              <button
                type="button"
                disabled={vpBusy}
                onClick={addVp}
                className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer transition-colors shrink-0"
              >
                {vpBusy ? 'Adding…' : 'Add VP'}
              </button>
            </div>
            {detail.vps.length > 0 && (
              <div className="mt-3 space-y-2">
                {detail.vps.map((vp) => (
                  <div
                    key={vp.id}
                    className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10"
                  >
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {vp.name} <span className="text-slate-400 font-medium">({vp.email})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeVp(vp.id, vp.name)}
                      className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                      title="Remove VP"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Post composer (President / VP only) */}
      {canPost && (
        <div className="bg-white dark:bg-[#0c1524] border border-teal-200 dark:border-teal-500/30 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-teal-500" /> New Announcement
          </h3>
          <input
            className={`${inputCls} mt-3`}
            placeholder="Announcement title"
            value={postForm.title}
            onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
          />
          <textarea
            className={`${inputCls} mt-2.5`}
            rows={3}
            placeholder="Share an update with every member of this club…"
            value={postForm.body}
            onChange={(e) => setPostForm({ ...postForm, body: e.target.value })}
          />
          <div className="flex justify-end mt-3">
            <button
              type="button"
              disabled={postBusy || !postForm.body.trim()}
              onClick={submitPost}
              className="px-5 py-2.5 rounded-full bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              {postBusy ? 'Publishing…' : 'Publish'}
            </button>
          </div>
        </div>
      )}

      {/* Announcements feed */}
      <div className="space-y-3">
        <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-slate-400" /> Announcements
          <span className="text-[11px] font-semibold text-slate-400">({detail.posts.length})</span>
        </h3>
        {detail.posts.length === 0 ? (
          <div className="bg-white dark:bg-[#0c1524] border border-dashed border-slate-200 dark:border-white/10 rounded-2xl py-12 text-center">
            <p className="text-sm font-semibold text-slate-400">No announcements yet.</p>
            <p className="text-xs text-slate-400 mt-1">
              {detail.claimed
                ? 'The President and VPs can post updates for members here.'
                : 'Once this club is claimed, its President can post here.'}
            </p>
          </div>
        ) : (
          detail.posts.map((post) => (
            <article
              key={post.id}
              className="bg-white dark:bg-[#0c1524] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{post.authorName}</span>
                  {post.authorRole === 'president' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-300 text-[10px] font-bold">
                      <Crown className="w-3 h-3" /> President
                    </span>
                  )}
                  {post.authorRole === 'vp' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-300 text-[10px] font-bold">
                      <BadgeCheck className="w-3 h-3" /> Vice President
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400">{formatDate(post.createdAt)}</span>
                </div>
                {(post.authorId === currentUser.id || isPresident) && (
                  <button
                    type="button"
                    onClick={() => deletePost(post.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                    title="Delete announcement"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              {post.title && (
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-2">{post.title}</h4>
              )}
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 whitespace-pre-wrap leading-relaxed">
                {post.body}
              </p>
            </article>
          ))
        )}
      </div>
    </div>
  );
};
