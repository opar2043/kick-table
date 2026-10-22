import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Plus,
  Layers,
  Users,
  CalendarDays,
  Target,
  Flame,
  ChevronRight,
  MoreVertical,
  Pencil,
  Trash2,
  AlertCircle
} from 'lucide-react-native';
import { useToast } from '../../../src/context/ToastContext';
import api from '../../../src/lib/api';
import {
  Card,
  Button,
  EmptyState,
  BottomSheet,
  ConfirmDialog,
  Skeleton,
  Input,
  StatCard,
  ProgressBar,
  ChampionBadge
} from '../../../src/components';

interface GroupSummary {
  id: string;
  name: string;
  teamCount: number;
  totalFixtures: number;
  playedFixtures: number;
  progress: number;
  isComplete: boolean;
  topTeam: { name: string } | null;
  topStatus: 'Champion' | 'Leader';
}

interface PoolSummaryResponse {
  pool: {
    id: string;
    name: string;
  };
  groups: GroupSummary[];
  totals: {
    totalGroups: number;
    totalMatches: number;
    matchesPlayed: number;
    totalGoals: number;
    averageGoalsPerMatch: number;
  };
}

export default function PoolDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { showSuccess, showError } = useToast();

  const [data, setData] = useState<PoolSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add Group state
  const [addGroupModalVisible, setAddGroupModalVisible] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [addingGroup, setAddingGroup] = useState(false);

  // Group actions
  const [selectedGroup, setSelectedGroup] = useState<GroupSummary | null>(null);
  const [groupActionsVisible, setGroupActionsVisible] = useState(false);

  // Rename group
  const [renameGroupVisible, setRenameGroupVisible] = useState(false);
  const [renameGroupValue, setRenameGroupValue] = useState('');
  const [renamingGroup, setRenamingGroup] = useState(false);

  // Delete group
  const [deleteGroupVisible, setDeleteGroupVisible] = useState(false);
  const [deletingGroup, setDeletingGroup] = useState(false);

  const fetchPoolSummary = useCallback(async () => {
    if (!id) return;
    try {
      setError(null);
      const res = await api.get(`/pools/${id}/summary`);
      setData(res.data);
    } catch (err: any) {
      console.error('Fetch pool summary error:', err);
      setError(err.response?.data?.error || 'Failed to load pool details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPoolSummary();
  }, [fetchPoolSummary]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPoolSummary();
  };

  const handleAddGroup = async () => {
    const trimmed = newGroupName.trim();
    if (!trimmed) {
      showError('Please enter a group name');
      return;
    }

    setAddingGroup(true);
    try {
      await api.post(`/pools/${id}/groups`, { name: trimmed });
      showSuccess(`Group "${trimmed}" added!`);
      setNewGroupName('');
      setAddGroupModalVisible(false);
      fetchPoolSummary();
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to add group');
    } finally {
      setAddingGroup(false);
    }
  };

  const handleRenameGroup = async () => {
    if (!selectedGroup) return;
    const trimmed = renameGroupValue.trim();
    if (!trimmed) {
      showError('Please enter a group name');
      return;
    }

    setRenamingGroup(true);
    try {
      await api.patch(`/groups/${selectedGroup.id}`, { name: trimmed });
      showSuccess('Group renamed successfully');
      setRenameGroupVisible(false);
      setSelectedGroup(null);
      fetchPoolSummary();
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to rename group');
    } finally {
      setRenamingGroup(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!selectedGroup) return;
    setDeletingGroup(true);
    try {
      await api.delete(`/groups/${selectedGroup.id}`);
      showSuccess('Group deleted');
      setDeleteGroupVisible(false);
      setSelectedGroup(null);
      fetchPoolSummary();
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to delete group');
    } finally {
      setDeletingGroup(false);
    }
  };

  const suggestNextGroupName = () => {
    const existing = data?.groups || [];
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const nextChar = alphabet[existing.length % alphabet.length];
    return `Group ${nextChar}`;
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color="#0F172A" />
        </Pressable>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerSubtitle}>Tournament Pool</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {data?.pool?.name || 'Pool Details'}
          </Text>
        </View>

        <Pressable
          onPress={() => {
            setNewGroupName(suggestNextGroupName());
            setAddGroupModalVisible(true);
          }}
          style={styles.addGroupHeaderButton}
        >
          <Plus size={18} color="#FFFFFF" strokeWidth={2.5} />
          <Text style={styles.addGroupHeaderText}>Add</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.skeletonContainer}>
          <View style={styles.statsSkeletonRow}>
            <Skeleton width="48%" height={80} borderRadius={16} />
            <Skeleton width="48%" height={80} borderRadius={16} />
          </View>
          <View style={styles.statsSkeletonRow}>
            <Skeleton width="48%" height={80} borderRadius={16} />
            <Skeleton width="48%" height={80} borderRadius={16} />
          </View>
          <View style={{ height: 20 }} />
          {[1, 2].map(i => (
            <Skeleton key={i} width="100%" height={90} borderRadius={16} />
          ))}
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <AlertCircle size={36} color="#DC2626" />
          <Text style={styles.errorText}>{error}</Text>
          <Button title="Retry" onPress={fetchPoolSummary} variant="outline" size="sm" />
        </View>
      ) : (
        <FlatList
          data={data?.groups || []}
          keyExtractor={item => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#16A34A']}
              tintColor="#16A34A"
            />
          }
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.statsContainer}>
              <View style={styles.statsRow}>
                <StatCard
                  icon={<Layers size={18} color="#16A34A" />}
                  label="Total Groups"
                  value={data?.totals?.totalGroups || 0}
                  subtext="In this pool"
                />
                <StatCard
                  icon={<CalendarDays size={18} color="#0284C7" />}
                  label="Matches Played"
                  value={`${data?.totals?.matchesPlayed || 0}/${data?.totals?.totalMatches || 0}`}
                  subtext={
                    data?.totals?.totalMatches
                      ? `${Math.round(((data?.totals?.matchesPlayed || 0) / data.totals.totalMatches) * 100)}% completed`
                      : 'No matches yet'
                  }
                />
              </View>

              <View style={styles.statsRow}>
                <StatCard
                  icon={<Target size={18} color="#7C3AED" />}
                  label="Total Goals"
                  value={data?.totals?.totalGoals || 0}
                  subtext="Scored across groups"
                />
                <StatCard
                  icon={<Flame size={18} color="#EA580C" />}
                  label="Goals / Match"
                  value={data?.totals?.averageGoalsPerMatch || 0}
                  subtext="Average scoring rate"
                />
              </View>

              <View style={styles.groupsHeaderRow}>
                <Text style={styles.groupsSectionTitle}>Tournament Groups</Text>
                <Text style={styles.groupsCountBadge}>
                  {data?.groups?.length || 0}
                </Text>
              </View>
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon={<Layers size={32} color="#16A34A" />}
              title="No groups in this pool yet"
              description="Add tournament groups (e.g. Group A, Group B) to register teams, generate fixtures, and calculate tables."
              actionTitle="Add Group"
              onAction={() => {
                setNewGroupName(suggestNextGroupName());
                setAddGroupModalVisible(true);
              }}
              actionIcon={<Plus size={18} color="#FFFFFF" />}
            />
          }
          renderItem={({ item }) => (
            <Card
              onPress={() => router.push(`/(app)/group/${item.id}`)}
              style={styles.groupCard}
            >
              <View style={styles.groupCardHeader}>
                <View style={styles.groupTitleRow}>
                  <View style={styles.groupIconCircle}>
                    <Layers size={16} color="#16A34A" />
                  </View>
                  <Text style={styles.groupName}>{item.name}</Text>
                </View>

                <View style={styles.groupHeaderRight}>
                  {item.topTeam && (
                    <ChampionBadge
                      status={item.topStatus}
                      size="sm"
                    />
                  )}
                  <Pressable
                    onPress={() => {
                      setSelectedGroup(item);
                      setGroupActionsVisible(true);
                    }}
                    style={styles.moreButton}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <MoreVertical size={18} color="#64748B" />
                  </Pressable>
                </View>
              </View>

              {/* Progress & Team Info */}
              <View style={styles.groupDetailsRow}>
                <View style={styles.teamBadge}>
                  <Users size={13} color="#64748B" />
                  <Text style={styles.teamBadgeText}>
                    {item.teamCount} {item.teamCount === 1 ? 'Team' : 'Teams'}
                  </Text>
                </View>

                <Text style={styles.fixturesProgressText}>
                  {item.playedFixtures} of {item.totalFixtures} matches played
                </Text>
              </View>

              <ProgressBar progress={item.progress} style={{ marginTop: 8 }} />

              {item.topTeam && (
                <View style={styles.topTeamRow}>
                  <Text style={styles.topTeamLabel}>
                    {item.isComplete ? 'Champion:' : 'Current Leader:'}
                  </Text>
                  <Text style={styles.topTeamName}>{item.topTeam.name}</Text>
                </View>
              )}
            </Card>
          )}
        />
      )}

      {/* Add Group BottomSheet */}
      <BottomSheet
        visible={addGroupModalVisible}
        onClose={() => setAddGroupModalVisible(false)}
        title="Add Tournament Group"
      >
        <Input
          label="Group Name"
          placeholder="e.g. Group A"
          value={newGroupName}
          onChangeText={setNewGroupName}
          autoFocus
        />
        <Button
          title="Add Group"
          onPress={handleAddGroup}
          variant="primary"
          size="lg"
          loading={addingGroup}
        />
      </BottomSheet>

      {/* Group Actions Menu */}
      <BottomSheet
        visible={groupActionsVisible}
        onClose={() => setGroupActionsVisible(false)}
        title={selectedGroup?.name || 'Group Options'}
      >
        <View style={styles.menuList}>
          <Pressable
            onPress={() => {
              setGroupActionsVisible(false);
              setRenameGroupValue(selectedGroup?.name || '');
              setRenameGroupVisible(true);
            }}
            style={styles.menuItem}
          >
            <Pencil size={18} color="#0F172A" />
            <Text style={styles.menuItemText}>Rename Group</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setGroupActionsVisible(false);
              setDeleteGroupVisible(true);
            }}
            style={[styles.menuItem, styles.deleteMenuItem]}
          >
            <Trash2 size={18} color="#DC2626" />
            <Text style={[styles.menuItemText, { color: '#DC2626' }]}>
              Delete Group
            </Text>
          </Pressable>
        </View>
      </BottomSheet>

      {/* Rename Group BottomSheet */}
      <BottomSheet
        visible={renameGroupVisible}
        onClose={() => setRenameGroupVisible(false)}
        title="Rename Group"
      >
        <Input
          label="Group Name"
          value={renameGroupValue}
          onChangeText={setRenameGroupValue}
          autoFocus
        />
        <Button
          title="Save Changes"
          onPress={handleRenameGroup}
          variant="primary"
          size="lg"
          loading={renamingGroup}
        />
      </BottomSheet>

      {/* Delete Group Confirm Dialog */}
      <ConfirmDialog
        visible={deleteGroupVisible}
        title="Delete Group?"
        message={`Are you sure you want to delete "${selectedGroup?.name}"? All registered teams and scheduled fixtures will be deleted permanently.`}
        confirmText="Delete Group"
        isDestructive
        loading={deletingGroup}
        onConfirm={handleDeleteGroup}
        onCancel={() => setDeleteGroupVisible(false)}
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
  addGroupHeaderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16A34A',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 4
  },
  addGroupHeaderText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40
  },
  statsContainer: {
    paddingTop: 16,
    paddingBottom: 8
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12
  },
  groupsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 12
  },
  groupsSectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A'
  },
  groupsCountBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: '#16A34A',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8
  },
  groupCard: {
    marginBottom: 14,
    padding: 16
  },
  groupCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10
  },
  groupTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1
  },
  groupIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center'
  },
  groupName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A'
  },
  groupHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  moreButton: {
    padding: 4
  },
  groupDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6
  },
  teamBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  teamBadgeText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600'
  },
  fixturesProgressText: {
    fontSize: 12,
    color: '#94A3B8'
  },
  topTeamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 6
  },
  topTeamLabel: {
    fontSize: 12,
    color: '#64748B'
  },
  topTeamName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D'
  },
  skeletonContainer: {
    padding: 20,
    gap: 12
  },
  statsSkeletonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  errorContainer: {
    padding: 32,
    alignItems: 'center',
    gap: 12
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '600'
  },
  menuList: {
    paddingBottom: 8
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 12
  },
  menuItemText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A'
  },
  deleteMenuItem: {
    borderBottomWidth: 0,
    marginTop: 4
  }
});
