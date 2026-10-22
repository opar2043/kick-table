import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Share,
  TextInput,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Users,
  CalendarDays,
  Table2,
  Plus,
  Share2,
  Trash2,
  Pencil,
  Sparkles,
  CheckCircle2,
  Clock,
  Shuffle,
  AlertCircle,
  Trophy
} from 'lucide-react-native';
import { useToast } from '../../../src/context/ToastContext';
import api from '../../../src/lib/api';
import {
  Card,
  Button,
  Input,
  EmptyState,
  BottomSheet,
  ConfirmDialog,
  Skeleton,
  TeamAvatar,
  ScoreStepper,
  StandingsTable,
  StandingsRow
} from '../../../src/components';

type TabType = 'teams' | 'fixtures' | 'table';

interface TeamItem {
  id: string;
  name: string;
}

interface FixtureItem {
  id: string;
  name?: string;
  round: number;
  homeTeam: { id: string; _id?: string; name: string };
  awayTeam: { id: string; _id?: string; name: string };
  homeScore: number | null;
  awayScore: number | null;
}

const MATCH_STAGE_PRESETS = [
  'Round of 16',
  'Quarter Final',
  'Semi Final',
  'Final',
  '3rd Place Playoff'
];

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { showSuccess, showError } = useToast();

  const [activeTab, setActiveTab] = useState<TabType>('teams');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [groupInfo, setGroupInfo] = useState<{ id: string; name: string; poolName?: string } | null>(null);

  // Teams tab state
  const [teams, setTeams] = useState<TeamItem[]>([]);
  const [newTeamName, setNewTeamName] = useState('');
  const [addingTeam, setAddingTeam] = useState(false);
  const [editTeamModal, setEditTeamModal] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<TeamItem | null>(null);
  const [editTeamName, setEditTeamName] = useState('');
  const [renamingTeam, setRenamingTeam] = useState(false);
  const [deleteTeamDialog, setDeleteTeamDialog] = useState(false);
  const [deletingTeam, setDeletingTeam] = useState(false);

  // Fixtures tab state
  const [fixtures, setFixtures] = useState<FixtureItem[]>([]);
  const [generateModal, setGenerateModal] = useState(false);
  const [generateMode, setGenerateMode] = useState<'single' | 'double'>('single');
  const [generating, setGenerating] = useState(false);
  const [selectedFixture, setSelectedFixture] = useState<FixtureItem | null>(null);
  const [scoreModal, setScoreModal] = useState(false);
  const [savingScore, setSavingScore] = useState(false);
  const [deleteFixtureDialog, setDeleteFixtureDialog] = useState(false);

  // Manual fixture state
  const [manualMatchModal, setManualMatchModal] = useState(false);
  const [manualHomeId, setManualHomeId] = useState('');
  const [manualAwayId, setManualAwayId] = useState('');
  const [manualRound, setManualRound] = useState('1');
  const [manualMatchName, setManualMatchName] = useState('');
  const [creatingMatch, setCreatingMatch] = useState(false);

  // Table tab state
  const [standingsData, setStandingsData] = useState<{
    table: StandingsRow[];
    isComplete: boolean;
    topStatus: 'Champion' | 'Leader';
    topTeam: StandingsRow | null;
    totalFixtures: number;
    playedFixtures: number;
    totalGoals: number;
  }>({
    table: [],
    isComplete: false,
    topStatus: 'Leader',
    topTeam: null,
    totalFixtures: 0,
    playedFixtures: 0,
    totalGoals: 0
  });

  const fetchGroupDetails = useCallback(async () => {
    if (!id) return;
    try {
      // 1. Group info
      const gRes = await api.get(`/groups/${id}`);
      setGroupInfo(gRes.data);

      // 2. Teams
      const tRes = await api.get(`/groups/${id}/teams`);
      setTeams(tRes.data);

      // 3. Fixtures
      const fRes = await api.get(`/groups/${id}/fixtures`);
      setFixtures(fRes.data);

      // 4. Standings
      const sRes = await api.get(`/groups/${id}/standings`);
      setStandingsData(sRes.data);
    } catch (err: any) {
      console.error('Fetch group details error:', err);
      showError(err.response?.data?.error || 'Failed to load group details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id, showError]);

  useEffect(() => {
    fetchGroupDetails();
  }, [fetchGroupDetails]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchGroupDetails();
  };

  // ================= TEAMS ACTIONS =================
  const handleAddTeam = async () => {
    const trimmed = newTeamName.trim();
    if (!trimmed) {
      showError('Please type a team name');
      return;
    }

    setAddingTeam(true);
    try {
      const res = await api.post(`/groups/${id}/teams`, { name: trimmed });
      setTeams(prev => [...prev, res.data]);
      setNewTeamName('');
      showSuccess(`Team "${trimmed}" added!`);
      // Refresh standings in background
      api.get(`/groups/${id}/standings`).then(r => setStandingsData(r.data));
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to add team');
    } finally {
      setAddingTeam(false);
    }
  };

  const handleRenameTeam = async () => {
    if (!selectedTeam) return;
    const trimmed = editTeamName.trim();
    if (!trimmed) {
      showError('Team name cannot be empty');
      return;
    }

    setRenamingTeam(true);
    try {
      const res = await api.patch(`/teams/${selectedTeam.id}`, { name: trimmed });
      setTeams(prev => prev.map(t => (t.id === selectedTeam.id ? res.data : t)));
      showSuccess('Team renamed');
      setEditTeamModal(false);
      setSelectedTeam(null);
      fetchGroupDetails();
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to rename team');
    } finally {
      setRenamingTeam(false);
    }
  };

  const handleDeleteTeam = async () => {
    if (!selectedTeam) return;
    setDeletingTeam(true);
    try {
      await api.delete(`/teams/${selectedTeam.id}`);
      setTeams(prev => prev.filter(t => t.id !== selectedTeam.id));
      showSuccess('Team deleted');
      setDeleteTeamDialog(false);
      setSelectedTeam(null);
      fetchGroupDetails();
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to delete team');
    } finally {
      setDeletingTeam(false);
    }
  };

  // ================= FIXTURES ACTIONS =================
  const handleGenerateFixtures = async () => {
    setGenerating(true);
    try {
      const res = await api.post(`/groups/${id}/fixtures/generate`, {
        mode: generateMode,
        replace: true
      });
      setFixtures(res.data);
      showSuccess(`Generated ${res.data.length} fixtures (${generateMode} round-robin)!`);
      setGenerateModal(false);
      fetchGroupDetails();
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to generate fixtures');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateManualMatch = async () => {
    if (!manualHomeId || !manualAwayId) {
      showError('Please select both home and away teams');
      return;
    }
    if (manualHomeId === manualAwayId) {
      showError('Home and away teams must be different');
      return;
    }

    setCreatingMatch(true);
    try {
      const res = await api.post(`/groups/${id}/fixtures`, {
        homeTeam: manualHomeId,
        awayTeam: manualAwayId,
        round: parseInt(manualRound, 10) || 1,
        name: manualMatchName.trim()
      });
      setFixtures(prev => [...prev, res.data]);
      showSuccess(manualMatchName.trim() ? `Match "${manualMatchName.trim()}" added!` : 'Match added successfully');
      setManualMatchModal(false);
      setManualHomeId('');
      setManualAwayId('');
      setManualMatchName('');
      fetchGroupDetails();
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to add match');
    } finally {
      setCreatingMatch(false);
    }
  };

  const handleSaveScore = async (homeScore: number | null, awayScore: number | null) => {
    if (!selectedFixture) return;
    setSavingScore(true);
    try {
      const res = await api.patch(`/fixtures/${selectedFixture.id}/score`, {
        homeScore,
        awayScore
      });
      setFixtures(prev =>
        prev.map(f => (f.id === selectedFixture.id ? res.data : f))
      );
      showSuccess('Score updated!');
      setScoreModal(false);
      setSelectedFixture(null);
      // Refresh standings table
      const sRes = await api.get(`/groups/${id}/standings`);
      setStandingsData(sRes.data);
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to save score');
    } finally {
      setSavingScore(false);
    }
  };

  const handleDeleteFixture = async () => {
    if (!selectedFixture) return;
    try {
      await api.delete(`/fixtures/${selectedFixture.id}`);
      setFixtures(prev => prev.filter(f => f.id !== selectedFixture.id));
      showSuccess('Match deleted');
      setDeleteFixtureDialog(false);
      setScoreModal(false);
      setSelectedFixture(null);
      fetchGroupDetails();
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to delete match');
    }
  };

  // ================= SHARE TABLE ACTION =================
  const handleShareTable = async () => {
    if (standingsData.table.length === 0) {
      showError('No standings available to share');
      return;
    }

    const title = `🏆 ${groupInfo?.name || 'Tournament Group'} Standings`;
    const pool = groupInfo?.poolName ? ` (${groupInfo.poolName})` : '';

    let message = `${title}${pool}\n`;
    message += `Status: ${standingsData.isComplete ? 'Tournament Complete (Champion Decided)' : 'Tournament In Progress'}\n\n`;
    message += `Pos  Team                  P   W  D  L  GD  Pts\n`;
    message += `----------------------------------------------\n`;

    standingsData.table.forEach(r => {
      const posStr = String(r.pos).padEnd(4, ' ');
      const nameStr = r.name.padEnd(20, ' ').substring(0, 20);
      const pStr = String(r.p).padStart(2, ' ');
      const wStr = String(r.w).padStart(2, ' ');
      const dStr = String(r.d).padStart(2, ' ');
      const lStr = String(r.l).padStart(2, ' ');
      const gdStr = (r.gd > 0 ? `+${r.gd}` : String(r.gd)).padStart(4, ' ');
      const ptsStr = String(r.pts).padStart(3, ' ');
      message += `${posStr} ${nameStr} ${pStr} ${wStr} ${dStr} ${lStr} ${gdStr}  ${ptsStr}\n`;
    });

    if (standingsData.topTeam) {
      message += `\n👑 ${standingsData.topStatus}: ${standingsData.topTeam.name} (${standingsData.topTeam.pts} Pts)`;
    }
    message += `\n\nShared via KickTable App`;

    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `${groupInfo?.name || 'Group'} Standings`,
          text: message
        });
      } else {
        await Share.share({ message });
      }
    } catch (err: any) {
      if (
        err?.name === 'AbortError' ||
        err?.message?.toLowerCase().includes('cancel') ||
        err?.message?.toLowerCase().includes('abort')
      ) {
        // User cancelled share sheet - standard user interaction, no error
        return;
      }
      console.warn('Share not completed:', err);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      const poolId = (groupInfo as any)?.pool || (groupInfo as any)?.poolId;
      if (poolId) {
        router.replace(`/(app)/pool/${poolId}`);
      } else {
        router.replace('/(app)');
      }
    }
  };

  // Group fixtures by round
  const groupedFixtures = fixtures.reduce((acc, fix) => {
    const roundKey = fix.round || 1;
    if (!acc[roundKey]) acc[roundKey] = [];
    acc[roundKey].push(fix);
    return acc;
  }, {} as Record<number, FixtureItem[]>);

  const roundNumbers = Object.keys(groupedFixtures)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header */}
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color="#0F172A" />
        </Pressable>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerSubtitle}>
            {groupInfo?.poolName || 'Tournament'}
          </Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {groupInfo?.name || 'Group'}
          </Text>
        </View>

        {activeTab === 'table' ? (
          <Pressable
            onPress={handleShareTable}
            style={styles.shareButton}
          >
            <Share2 size={16} color="#FFFFFF" strokeWidth={2.4} />
            <Text style={styles.shareText}>Share</Text>
          </Pressable>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {/* Tabs Switcher */}
      <View style={styles.tabsContainer}>
        <Pressable
          onPress={() => setActiveTab('teams')}
          style={[styles.tabButton, activeTab === 'teams' && styles.activeTabButton]}
        >
          <Users
            size={16}
            color={activeTab === 'teams' ? '#16A34A' : '#64748B'}
            strokeWidth={activeTab === 'teams' ? 2.5 : 2}
          />
          <Text
            style={[styles.tabText, activeTab === 'teams' && styles.activeTabText]}
          >
            Teams ({teams.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('fixtures')}
          style={[styles.tabButton, activeTab === 'fixtures' && styles.activeTabButton]}
        >
          <CalendarDays
            size={16}
            color={activeTab === 'fixtures' ? '#16A34A' : '#64748B'}
            strokeWidth={activeTab === 'fixtures' ? 2.5 : 2}
          />
          <Text
            style={[styles.tabText, activeTab === 'fixtures' && styles.activeTabText]}
          >
            Fixtures ({fixtures.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('table')}
          style={[styles.tabButton, activeTab === 'table' && styles.activeTabButton]}
        >
          <Table2
            size={16}
            color={activeTab === 'table' ? '#16A34A' : '#64748B'}
            strokeWidth={activeTab === 'table' ? 2.5 : 2}
          />
          <Text
            style={[styles.tabText, activeTab === 'table' && styles.activeTabText]}
          >
            Table
          </Text>
        </Pressable>
      </View>

      {/* Main Content Area */}
      {loading ? (
        <View style={styles.skeletonContainer}>
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} width="100%" height={60} borderRadius={14} />
          ))}
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          {/* ================= TAB 1: TEAMS ================= */}
          {activeTab === 'teams' && (
            <FlatList
              data={teams}
              keyExtractor={item => item.id}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={['#16A34A']}
                  tintColor="#16A34A"
                />
              }
              contentContainerStyle={styles.tabContent}
              ListHeaderComponent={
                <View style={styles.addTeamBox}>
                  <Text style={styles.addTeamHeaderTitle}>Add Team</Text>
                  <View style={styles.addTeamInputRow}>
                    <TextInput
                      placeholder="Type team name (e.g. Liverpool)"
                      placeholderTextColor="#94A3B8"
                      value={newTeamName}
                      onChangeText={setNewTeamName}
                      style={styles.teamTextInput}
                    />
                    <Pressable
                      onPress={handleAddTeam}
                      disabled={addingTeam}
                      style={({ pressed }) => [
                        styles.addTeamButton,
                        pressed && { backgroundColor: '#15803D' }
                      ]}
                    >
                      <Plus size={18} color="#FFFFFF" strokeWidth={2.5} />
                    </Pressable>
                  </View>
                </View>
              }
              ListEmptyComponent={
                <EmptyState
                  icon={<Users size={32} color="#16A34A" />}
                  title="No teams registered yet"
                  description="Add at least 2 teams above to generate round-robin fixtures and standings."
                />
              }
              renderItem={({ item }) => (
                <View style={styles.teamRow}>
                  <View style={styles.teamLeft}>
                    <TeamAvatar name={item.name} size={36} />
                    <Text style={styles.teamRowName}>{item.name}</Text>
                  </View>

                  <View style={styles.teamActions}>
                    <Pressable
                      onPress={() => {
                        setSelectedTeam(item);
                        setEditTeamName(item.name);
                        setEditTeamModal(true);
                      }}
                      style={styles.teamActionBtn}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Pencil size={16} color="#64748B" />
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        setSelectedTeam(item);
                        setDeleteTeamDialog(true);
                      }}
                      style={styles.teamActionBtn}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Trash2 size={16} color="#DC2626" />
                    </Pressable>
                  </View>
                </View>
              )}
            />
          )}

          {/* ================= TAB 2: FIXTURES ================= */}
          {activeTab === 'fixtures' && (
            <ScrollView
              contentContainerStyle={styles.tabContent}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={['#16A34A']}
                  tintColor="#16A34A"
                />
              }
            >
              {/* Fixtures Action Bar */}
              <View style={styles.fixturesActionRow}>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Generate Fixtures"
                    onPress={() => setGenerateModal(true)}
                    variant="primary"
                    size="sm"
                    icon={<Shuffle size={15} color="#FFFFFF" />}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Add Match"
                    onPress={() => {
                      if (teams.length < 2) {
                        showError('Add at least 2 teams first');
                        return;
                      }
                      setManualMatchModal(true);
                    }}
                    variant="outline"
                    size="sm"
                    icon={<Plus size={15} color="#0F172A" />}
                  />
                </View>
              </View>

              {fixtures.length === 0 ? (
                <EmptyState
                  icon={<CalendarDays size={32} color="#16A34A" />}
                  title="No fixtures scheduled"
                  description="Tap 'Generate Fixtures' to automatically create balanced single or double round-robin matchdays with the circle method."
                  actionTitle="Generate Fixtures"
                  onAction={() => {
                    if (teams.length < 2) {
                      showError('Add at least 2 teams before generating fixtures');
                      return;
                    }
                    setGenerateModal(true);
                  }}
                  actionIcon={<Shuffle size={16} color="#FFFFFF" />}
                />
              ) : (
                roundNumbers.map(roundNum => {
                  const roundFixtures = groupedFixtures[roundNum] || [];
                  return (
                    <View key={roundNum} style={styles.roundSection}>
                      <View style={styles.roundHeaderRow}>
                        <Text style={styles.roundHeaderText}>Matchday {roundNum}</Text>
                        <Text style={styles.roundMatchesCount}>
                          {roundFixtures.length} {roundFixtures.length === 1 ? 'Match' : 'Matches'}
                        </Text>
                      </View>

                      {roundFixtures.map(fix => {
                        const isPlayed =
                          fix.homeScore !== null && fix.awayScore !== null;
                        const homeName = fix.homeTeam?.name || 'Home Team';
                        const awayName = fix.awayTeam?.name || 'Away Team';

                        return (
                          <Card
                            key={fix.id}
                            onPress={() => {
                              setSelectedFixture(fix);
                              setScoreModal(true);
                            }}
                            style={styles.fixtureCard}
                          >
                            {fix.name ? (
                              <View style={styles.fixtureStageBadge}>
                                <Trophy size={12} color="#16A34A" strokeWidth={2.4} />
                                <Text style={styles.fixtureStageBadgeText}>{fix.name}</Text>
                              </View>
                            ) : null}

                            <View style={styles.matchupRow}>
                              {/* Home Team */}
                              <View style={styles.fixtureTeamHome}>
                                <Text style={styles.fixtureTeamName} numberOfLines={1}>
                                  {homeName}
                                </Text>
                                <TeamAvatar name={homeName} size={28} />
                              </View>

                              {/* Score or VS Chip */}
                              <View style={styles.scoreBadgeContainer}>
                                {isPlayed ? (
                                  <View style={styles.scorePlayedBox}>
                                    <Text style={styles.scoreText}>
                                      {fix.homeScore} - {fix.awayScore}
                                    </Text>
                                  </View>
                                ) : (
                                  <View style={styles.scoreScheduledBox}>
                                    <Text style={styles.vsText}>VS</Text>
                                  </View>
                                )}
                              </View>

                              {/* Away Team */}
                              <View style={styles.fixtureTeamAway}>
                                <TeamAvatar name={awayName} size={28} />
                                <Text style={styles.fixtureTeamName} numberOfLines={1}>
                                  {awayName}
                                </Text>
                              </View>
                            </View>

                            {/* Status Chip */}
                            <View style={styles.fixtureFooter}>
                              <View
                                style={[
                                  styles.statusChip,
                                  isPlayed ? styles.chipPlayed : styles.chipScheduled
                                ]}
                              >
                                {isPlayed ? (
                                  <CheckCircle2 size={11} color="#15803D" />
                                ) : (
                                  <Clock size={11} color="#64748B" />
                                )}
                                <Text
                                  style={[
                                    styles.statusChipText,
                                    isPlayed ? styles.textPlayed : styles.textScheduled
                                  ]}
                                >
                                  {isPlayed ? 'Played' : 'Scheduled'}
                                </Text>
                              </View>
                              <Text style={styles.tapToScorePrompt}>Tap to edit score</Text>
                            </View>
                          </Card>
                        );
                      })}
                    </View>
                  );
                })
              )}
            </ScrollView>
          )}

          {/* ================= TAB 3: TABLE ================= */}
          {activeTab === 'table' && (
            <ScrollView
              contentContainerStyle={styles.tabContent}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={['#16A34A']}
                  tintColor="#16A34A"
                />
              }
            >
              {standingsData.table.length === 0 ? (
                <EmptyState
                  icon={<Table2 size={32} color="#16A34A" />}
                  title="No standings table yet"
                  description="Add teams and enter fixture scorelines to generate the live points table."
                />
              ) : (
                <StandingsTable
                  table={standingsData.table}
                  isComplete={standingsData.isComplete}
                  topStatus={standingsData.topStatus}
                  topTeam={standingsData.topTeam}
                />
              )}
            </ScrollView>
          )}
        </View>
      )}

      {/* ================= MODALS & BOTTOM SHEETS ================= */}

      {/* Edit Team Modal */}
      <BottomSheet
        visible={editTeamModal}
        onClose={() => setEditTeamModal(false)}
        title="Rename Team"
      >
        <Input
          label="Team Name"
          value={editTeamName}
          onChangeText={setEditTeamName}
          autoFocus
        />
        <Button
          title="Save Changes"
          onPress={handleRenameTeam}
          variant="primary"
          size="lg"
          loading={renamingTeam}
        />
      </BottomSheet>

      {/* Delete Team Dialog */}
      <ConfirmDialog
        visible={deleteTeamDialog}
        title="Delete Team?"
        message={`Are you sure you want to delete "${selectedTeam?.name}"? All fixtures and scores involving this team will also be deleted.`}
        confirmText="Delete Team"
        isDestructive
        loading={deletingTeam}
        onConfirm={handleDeleteTeam}
        onCancel={() => setDeleteTeamDialog(false)}
      />

      {/* Generate Fixtures Modal */}
      <BottomSheet
        visible={generateModal}
        onClose={() => setGenerateModal(false)}
        title="Generate Round-Robin Fixtures"
      >
        <Text style={styles.modalSubheading}>
          Select format for {teams.length} teams using the circle scheduling method:
        </Text>

        <View style={styles.modeOptionRow}>
          <Pressable
            onPress={() => setGenerateMode('single')}
            style={[
              styles.modeCard,
              generateMode === 'single' && styles.modeCardSelected
            ]}
          >
            <Text
              style={[
                styles.modeCardTitle,
                generateMode === 'single' && styles.modeCardTitleSelected
              ]}
            >
              Single Round
            </Text>
            <Text style={styles.modeCardDesc}>
              Each team plays every other team once
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setGenerateMode('double')}
            style={[
              styles.modeCard,
              generateMode === 'double' && styles.modeCardSelected
            ]}
          >
            <Text
              style={[
                styles.modeCardTitle,
                generateMode === 'double' && styles.modeCardTitleSelected
              ]}
            >
              Double Round
            </Text>
            <Text style={styles.modeCardDesc}>
              Home and away matches for all teams
            </Text>
          </Pressable>
        </View>

        {fixtures.length > 0 && (
          <View style={styles.replaceNoticeBox}>
            <AlertCircle size={16} color="#B45309" />
            <Text style={styles.replaceNoticeText}>
              Note: Generating new fixtures will replace existing fixtures and scores for this group.
            </Text>
          </View>
        )}

        <Button
          title={`Generate ${generateMode === 'single' ? 'Single' : 'Double'} Fixtures`}
          onPress={handleGenerateFixtures}
          variant="primary"
          size="lg"
          loading={generating}
        />
      </BottomSheet>

      {/* Manual Match Modal */}
      <BottomSheet
        visible={manualMatchModal}
        onClose={() => setManualMatchModal(false)}
        title="Add Single Match"
      >
        <Text style={styles.modalFieldLabel}>Match Stage / Name (Optional)</Text>
        <View style={styles.presetsContainer}>
          {MATCH_STAGE_PRESETS.map(stage => {
            const isSelected = manualMatchName === stage;
            return (
              <Pressable
                key={stage}
                onPress={() => setManualMatchName(isSelected ? '' : stage)}
                style={[
                  styles.presetChip,
                  isSelected && styles.presetChipSelected
                ]}
              >
                <Text
                  style={[
                    styles.presetChipText,
                    isSelected && styles.presetChipTextSelected
                  ]}
                >
                  {stage}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Input
          placeholder="e.g. Round of 16, Semi Final, Final..."
          value={manualMatchName}
          onChangeText={setManualMatchName}
        />

        <Text style={styles.modalFieldLabel}>Home Team</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.teamPillScroll}>
          {teams.map(t => (
            <Pressable
              key={t.id}
              onPress={() => setManualHomeId(t.id)}
              style={[
                styles.teamPill,
                manualHomeId === t.id && styles.teamPillSelected
              ]}
            >
              <TeamAvatar name={t.name} size={20} />
              <Text
                style={[
                  styles.teamPillText,
                  manualHomeId === t.id && styles.teamPillTextSelected
                ]}
              >
                {t.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.modalFieldLabel}>Away Team</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.teamPillScroll}>
          {teams.map(t => (
            <Pressable
              key={t.id}
              onPress={() => setManualAwayId(t.id)}
              style={[
                styles.teamPill,
                manualAwayId === t.id && styles.teamPillSelected
              ]}
            >
              <TeamAvatar name={t.name} size={20} />
              <Text
                style={[
                  styles.teamPillText,
                  manualAwayId === t.id && styles.teamPillTextSelected
                ]}
              >
                {t.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Input
          label="Round Number"
          placeholder="1"
          keyboardType="number-pad"
          value={manualRound}
          onChangeText={setManualRound}
        />

        <Button
          title="Create Match"
          onPress={handleCreateManualMatch}
          variant="primary"
          size="lg"
          fullWidth
          loading={creatingMatch}
        />
      </BottomSheet>

      {/* Score Stepper BottomSheet */}
      <BottomSheet
        visible={scoreModal}
        onClose={() => setScoreModal(false)}
        title={selectedFixture?.name ? `${selectedFixture.name} • Score` : 'Enter Match Score'}
      >
        {selectedFixture && (
          <ScoreStepper
            homeTeamName={selectedFixture.homeTeam?.name || 'Home'}
            awayTeamName={selectedFixture.awayTeam?.name || 'Away'}
            initialHomeScore={selectedFixture.homeScore}
            initialAwayScore={selectedFixture.awayScore}
            onSave={handleSaveScore}
            onDeleteMatch={() => setDeleteFixtureDialog(true)}
            saving={savingScore}
          />
        )}
      </BottomSheet>

      {/* Delete Fixture Dialog */}
      <ConfirmDialog
        visible={deleteFixtureDialog}
        title="Delete Match?"
        message="Are you sure you want to delete this fixture?"
        confirmText="Delete Match"
        isDestructive
        onConfirm={handleDeleteFixture}
        onCancel={() => setDeleteFixtureDialog(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EDE8'
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F7FAF8',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5EDE8'
  },
  headerTitleContainer: {
    flex: 1,
    marginHorizontal: 12
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16A34A',
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A'
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16A34A',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 6
  },
  shareText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#F7FAF8',
    padding: 6,
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5EDE8',
    gap: 6
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6
  },
  activeTabButton: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B'
  },
  activeTabText: {
    color: '#16A34A',
    fontWeight: '700'
  },
  tabContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 12
  },
  skeletonContainer: {
    padding: 20,
    gap: 12
  },
  addTeamBox: {
    backgroundColor: '#F7FAF8',
    borderColor: '#E5EDE8',
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16
  },
  addTeamHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8
  },
  addTeamInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  teamTextInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderColor: '#CBD5E1',
    borderWidth: 1.5,
    borderRadius: 12,
    height: 44,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#0F172A'
  },
  addTeamButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center'
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderColor: '#E5EDE8',
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1
  },
  teamLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1
  },
  teamRowName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1
  },
  teamActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  teamActionBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F8FAFC'
  },
  fixturesActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16
  },
  roundSection: {
    marginBottom: 20
  },
  roundHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    marginBottom: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: '#E5EDE8'
  },
  roundHeaderText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A'
  },
  roundMatchesCount: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600'
  },
  fixtureCard: {
    marginBottom: 10,
    padding: 14
  },
  matchupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  fixtureTeamHome: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8
  },
  fixtureTeamAway: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 8
  },
  fixtureTeamName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    maxWidth: 95
  },
  scoreBadgeContainer: {
    paddingHorizontal: 12,
    alignItems: 'center'
  },
  scorePlayedBox: {
    backgroundColor: '#F0FDF4',
    borderColor: '#DCFCE7',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 12
  },
  scoreText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#15803D'
  },
  scoreScheduledBox: {
    backgroundColor: '#F7FAF8',
    borderColor: '#E5EDE8',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 10
  },
  vsText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#94A3B8'
  },
  fixtureFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC'
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    gap: 4
  },
  chipPlayed: {
    backgroundColor: '#DCFCE7'
  },
  chipScheduled: {
    backgroundColor: '#F1F5F9'
  },
  statusChipText: {
    fontSize: 10,
    fontWeight: '700'
  },
  textPlayed: {
    color: '#15803D'
  },
  textScheduled: {
    color: '#64748B'
  },
  tapToScorePrompt: {
    fontSize: 11,
    color: '#94A3B8'
  },
  modalSubheading: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 16
  },
  modeOptionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16
  },
  modeCard: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#E5EDE8',
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F7FAF8'
  },
  modeCardSelected: {
    borderColor: '#16A34A',
    backgroundColor: '#F0FDF4'
  },
  modeCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4
  },
  modeCardTitleSelected: {
    color: '#15803D'
  },
  modeCardDesc: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 15
  },
  replaceNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    padding: 10,
    borderRadius: 10,
    gap: 8,
    marginBottom: 16
  },
  replaceNoticeText: {
    fontSize: 12,
    color: '#92400E',
    flex: 1
  },
  modalFieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 6
  },
  teamPillScroll: {
    flexDirection: 'row',
    marginBottom: 14
  },
  teamPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7FAF8',
    borderColor: '#E5EDE8',
    borderWidth: 1.5,
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
    gap: 6
  },
  teamPillSelected: {
    borderColor: '#16A34A',
    backgroundColor: '#DCFCE7'
  },
  teamPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A'
  },
  teamPillTextSelected: {
    color: '#15803D',
    fontWeight: '700'
  },
  presetsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.2,
    borderColor: '#E2E8F0'
  },
  presetChipSelected: {
    backgroundColor: '#DCFCE7',
    borderColor: '#16A34A'
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569'
  },
  presetChipTextSelected: {
    color: '#15803D',
    fontWeight: '700'
  },
  fixtureStageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#F0FDF4',
    borderColor: '#DCFCE7',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 10,
    gap: 5
  },
  fixtureStageBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16A34A',
    letterSpacing: 0.2
  }
});
