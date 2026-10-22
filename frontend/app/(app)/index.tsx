import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  TextInput
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Trophy,
  Plus,
  Search,
  User as UserIcon,
  ChevronRight,
  MoreVertical,
  Pencil,
  Copy,
  Trash2,
  Calendar,
  Layers,
  AlertCircle
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useToast } from '../../src/context/ToastContext';
import api from '../../src/lib/api';
import {
  Card,
  Button,
  EmptyState,
  BottomSheet,
  ConfirmDialog,
  Skeleton,
  Input
} from '../../src/components';

interface PoolItem {
  id: string;
  name: string;
  groupCount: number;
  createdAt: string;
}

export default function PoolsScreen() {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const router = useRouter();

  const [pools, setPools] = useState<PoolItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Modals state
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newPoolName, setNewPoolName] = useState('');
  const [creating, setCreating] = useState(false);

  // Selected pool for actions
  const [actionPool, setActionPool] = useState<PoolItem | null>(null);
  const [actionsSheetVisible, setActionsSheetVisible] = useState(false);

  // Rename state
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [renaming, setRenaming] = useState(false);

  // Delete state
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchPools = useCallback(async () => {
    try {
      setError(null);
      const res = await api.get('/pools');
      setPools(res.data);
    } catch (err: any) {
      console.error('Fetch pools error:', err);
      setError(err.response?.data?.error || 'Failed to load tournament pools');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPools();
  }, [fetchPools]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPools();
  };

  const handleCreatePool = async () => {
    const trimmed = newPoolName.trim();
    if (!trimmed) {
      showError('Please enter a pool name');
      return;
    }

    setCreating(true);
    try {
      const res = await api.post('/pools', { name: trimmed });
      setPools(prev => [res.data, ...prev]);
      showSuccess(`Pool "${trimmed}" created!`);
      setNewPoolName('');
      setCreateModalVisible(false);
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to create pool');
    } finally {
      setCreating(false);
    }
  };

  const handleRenamePool = async () => {
    if (!actionPool) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      showError('Please enter a pool name');
      return;
    }

    setRenaming(true);
    try {
      const res = await api.patch(`/pools/${actionPool.id}`, { name: trimmed });
      setPools(prev =>
        prev.map(p => (p.id === actionPool.id ? { ...p, name: res.data.name } : p))
      );
      showSuccess('Pool renamed successfully');
      setRenameModalVisible(false);
      setActionPool(null);
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to rename pool');
    } finally {
      setRenaming(false);
    }
  };

  const handleDuplicatePool = async () => {
    if (!actionPool) return;
    setActionsSheetVisible(false);
    try {
      const res = await api.post(`/pools/${actionPool.id}/duplicate`);
      setPools(prev => [res.data, ...prev]);
      showSuccess(`Pool duplicated as "${res.data.name}"`);
      setActionPool(null);
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to duplicate pool');
    }
  };

  const handleDeletePool = async () => {
    if (!actionPool) return;
    setDeleting(true);
    try {
      await api.delete(`/pools/${actionPool.id}`);
      setPools(prev => prev.filter(p => p.id !== actionPool.id));
      showSuccess('Pool deleted');
      setDeleteConfirmVisible(false);
      setActionPool(null);
    } catch (err: any) {
      showError(err.response?.data?.error || 'Failed to delete pool');
    } finally {
      setDeleting(false);
    }
  };

  const filteredPools = pools.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.greetingText}>Hello,</Text>
          <Text style={styles.userNameText}>
            {user?.name ? user.name : 'Tournament Organizer'}
          </Text>
        </View>

        <Pressable
          onPress={() => router.push('/(app)/profile')}
          style={({ pressed }) => [
            styles.profileButton,
            pressed && { backgroundColor: '#DCFCE7' }
          ]}
        >
          <UserIcon size={20} color="#16A34A" />
        </Pressable>
      </View>

      {/* Search & Actions Bar */}
      <View style={styles.searchBarContainer}>
        <View style={styles.searchBox}>
          <Search size={18} color="#94A3B8" />
          <TextInput
            placeholder="Search tournament pools..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
        </View>

        <Pressable
          onPress={() => setCreateModalVisible(true)}
          style={({ pressed }) => [
            styles.newPoolButton,
            pressed && { backgroundColor: '#15803D' }
          ]}
        >
          <Plus size={18} color="#FFFFFF" strokeWidth={2.5} />
          <Text style={styles.newPoolText}>New</Text>
        </Pressable>
      </View>

      {/* Main List / Content */}
      {loading ? (
        <View style={styles.skeletonContainer}>
          {[1, 2, 3].map(i => (
            <View key={i} style={styles.skeletonCard}>
              <Skeleton width="60%" height={22} borderRadius={6} />
              <View style={{ height: 10 }} />
              <Skeleton width="40%" height={16} borderRadius={6} />
            </View>
          ))}
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <AlertCircle size={36} color="#DC2626" />
          <Text style={styles.errorText}>{error}</Text>
          <Button title="Retry" onPress={fetchPools} variant="outline" size="sm" />
        </View>
      ) : (
        <FlatList
          data={filteredPools}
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
          ListEmptyComponent={
            <EmptyState
              icon={<Trophy size={32} color="#16A34A" />}
              title={searchQuery ? 'No pools matched' : 'No tournament pools yet'}
              description={
                searchQuery
                  ? 'Try searching with a different tournament name.'
                  : 'Create your first tournament pool to group teams, schedule fixtures, and calculate tables.'
              }
              actionTitle={searchQuery ? undefined : 'Create First Pool'}
              onAction={searchQuery ? undefined : () => setCreateModalVisible(true)}
              actionIcon={<Plus size={18} color="#FFFFFF" />}
            />
          }
          renderItem={({ item }) => {
            const formattedDate = item.createdAt
              ? new Date(item.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })
              : 'Recently created';

            return (
              <Card
                onPress={() => router.push(`/(app)/pool/${item.id}`)}
                style={styles.poolCard}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleRow}>
                    <View style={styles.trophySmallCircle}>
                      <Trophy size={16} color="#16A34A" />
                    </View>
                    <Text style={styles.poolName} numberOfLines={1}>
                      {item.name}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => {
                      setActionPool(item);
                      setActionsSheetVisible(true);
                    }}
                    style={styles.moreButton}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <MoreVertical size={18} color="#64748B" />
                  </Pressable>
                </View>

                <View style={styles.cardFooter}>
                  <View style={styles.chipRow}>
                    <View style={styles.groupChip}>
                      <Layers size={13} color="#15803D" />
                      <Text style={styles.groupChipText}>
                        {item.groupCount} {item.groupCount === 1 ? 'Group' : 'Groups'}
                      </Text>
                    </View>

                    <View style={styles.dateChip}>
                      <Calendar size={13} color="#64748B" />
                      <Text style={styles.dateText}>{formattedDate}</Text>
                    </View>
                  </View>

                  <ChevronRight size={18} color="#94A3B8" />
                </View>
              </Card>
            );
          }}
        />
      )}

      {/* Create Pool BottomSheet */}
      <BottomSheet
        visible={createModalVisible}
        onClose={() => setCreateModalVisible(false)}
        title="Create Tournament Pool"
      >
        <Input
          label="Pool Name"
          placeholder="e.g. Summer Champions League 2026"
          value={newPoolName}
          onChangeText={setNewPoolName}
          autoFocus
        />
        <Button
          title="Create Pool"
          onPress={handleCreatePool}
          variant="primary"
          size="lg"
          loading={creating}
        />
      </BottomSheet>

      {/* Pool Actions Menu BottomSheet */}
      <BottomSheet
        visible={actionsSheetVisible}
        onClose={() => setActionsSheetVisible(false)}
        title={actionPool?.name || 'Pool Actions'}
      >
        <View style={styles.menuList}>
          <Pressable
            onPress={() => {
              setActionsSheetVisible(false);
              setRenameValue(actionPool?.name || '');
              setRenameModalVisible(true);
            }}
            style={styles.menuItem}
          >
            <Pencil size={18} color="#0F172A" />
            <Text style={styles.menuItemText}>Rename Pool</Text>
          </Pressable>

          <Pressable
            onPress={handleDuplicatePool}
            style={styles.menuItem}
          >
            <Copy size={18} color="#0F172A" />
            <Text style={styles.menuItemText}>Duplicate Pool (with Groups & Teams)</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setActionsSheetVisible(false);
              setDeleteConfirmVisible(true);
            }}
            style={[styles.menuItem, styles.deleteMenuItem]}
          >
            <Trash2 size={18} color="#DC2626" />
            <Text style={[styles.menuItemText, { color: '#DC2626' }]}>
              Delete Pool
            </Text>
          </Pressable>
        </View>
      </BottomSheet>

      {/* Rename Pool Modal */}
      <BottomSheet
        visible={renameModalVisible}
        onClose={() => setRenameModalVisible(false)}
        title="Rename Tournament Pool"
      >
        <Input
          label="Pool Name"
          value={renameValue}
          onChangeText={setRenameValue}
          autoFocus
        />
        <Button
          title="Save Changes"
          onPress={handleRenamePool}
          variant="primary"
          size="lg"
          loading={renaming}
        />
      </BottomSheet>

      {/* Delete Pool Confirm Dialog */}
      <ConfirmDialog
        visible={deleteConfirmVisible}
        title="Delete Tournament Pool?"
        message={`Are you sure you want to delete "${actionPool?.name}"? All associated groups, teams, and match fixtures will be permanently removed.`}
        confirmText="Delete Pool"
        isDestructive
        loading={deleting}
        onConfirm={handleDeletePool}
        onCancel={() => setDeleteConfirmVisible(false)}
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
    paddingTop: 12,
    paddingBottom: 16
  },
  headerLeft: {
    flex: 1
  },
  greetingText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600'
  },
  userNameText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A'
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center'
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 10
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7FAF8',
    borderColor: '#E5EDE8',
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    height: '100%'
  },
  newPoolButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16A34A',
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    gap: 6
  },
  newPoolText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    flexGrow: 1
  },
  poolCard: {
    marginBottom: 14,
    padding: 16
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10
  },
  trophySmallCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center'
  },
  poolName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1
  },
  moreButton: {
    padding: 4
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 12
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  groupChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
    gap: 4
  },
  groupChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D'
  },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  dateText: {
    fontSize: 12,
    color: '#64748B'
  },
  skeletonContainer: {
    paddingHorizontal: 20,
    gap: 12
  },
  skeletonCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5EDE8',
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 16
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
