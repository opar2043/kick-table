import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  User as UserIcon,
  Mail,
  Trophy,
  Layers,
  Users,
  LogOut,
  Pencil,
  Check
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useToast } from '../../src/context/ToastContext';
import api from '../../src/lib/api';
import {
  Card,
  Button,
  Input,
  ConfirmDialog,
  StatCard
} from '../../src/components';

export default function ProfileScreen() {
  const { user, updateUser, logout } = useAuth();
  const { showSuccess, showError } = useToast();
  const router = useRouter();

  const [nameInput, setNameInput] = useState(user?.name || '');
  const [isEditingName, setIsEditingName] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [logoutDialogVisible, setLogoutDialogVisible] = useState(false);

  // Organizer totals
  const [totals, setTotals] = useState({
    pools: 0,
    groups: 0,
    teams: 0
  });

  useEffect(() => {
    fetchOrganizerStats();
  }, []);

  const fetchOrganizerStats = async () => {
    try {
      // Fetch user's pools to calculate statistics
      const poolsRes = await api.get('/pools');
      const pools = poolsRes.data || [];
      const totalPools = pools.length;
      let totalGroups = 0;
      let totalTeams = 0;

      // Fetch summary of each pool to sum groups and teams
      for (const p of pools) {
        totalGroups += (p.groupCount || 0);
      }

      setTotals({
        pools: totalPools,
        groups: totalGroups,
        teams: totalTeams
      });

      // Get accurate group summaries in background
      Promise.all(
        pools.map((p: any) =>
          api.get(`/pools/${p.id}/summary`).catch(() => ({ data: null }))
        )
      ).then(results => {
        let gCount = 0;
        let tCount = 0;
        results.forEach(res => {
          if (res && res.data && res.data.groups) {
            gCount += res.data.groups.length;
            res.data.groups.forEach((g: any) => {
              tCount += (g.teamCount || 0);
            });
          }
        });
        setTotals({
          pools: totalPools,
          groups: gCount,
          teams: tCount
        });
      });
    } catch (err) {
      console.error('Fetch stats error:', err);
    }
  };

  const handleSaveName = async () => {
    if (!nameInput.trim()) {
      showError('Name cannot be empty');
      return;
    }

    setSavingName(true);
    const result = await updateUser(nameInput.trim());
    setSavingName(false);

    if (result.success) {
      showSuccess('Profile name updated!');
      setIsEditingName(false);
    } else {
      showError(result.error || 'Failed to update name');
    }
  };

  const handleLogout = async () => {
    setLogoutDialogVisible(false);
    await logout();
    showSuccess('Logged out successfully');
    router.replace('/(auth)/login');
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
        <Text style={styles.headerTitle}>Organizer Profile</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Profile Card */}
        <Card style={styles.profileCard}>
          <View style={styles.avatarLarge}>
            <UserIcon size={40} color="#16A34A" strokeWidth={2.2} />
          </View>

          {isEditingName ? (
            <View style={styles.editNameContainer}>
              <Input
                label="Organizer Name"
                value={nameInput}
                onChangeText={setNameInput}
                autoFocus
              />
              <View style={styles.editActionsRow}>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Cancel"
                    onPress={() => {
                      setNameInput(user?.name || '');
                      setIsEditingName(false);
                    }}
                    variant="outline"
                    size="sm"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Save"
                    onPress={handleSaveName}
                    variant="primary"
                    size="sm"
                    loading={savingName}
                    icon={<Check size={16} color="#FFFFFF" />}
                  />
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.profileInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.userName}>{user?.name || 'Organizer'}</Text>
                <Pressable
                  onPress={() => setIsEditingName(true)}
                  style={styles.editIconButton}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Pencil size={16} color="#16A34A" />
                </Pressable>
              </View>

              <View style={styles.emailRow}>
                <Mail size={14} color="#64748B" />
                <Text style={styles.userEmail}>{user?.email}</Text>
              </View>
            </View>
          )}
        </Card>

        {/* Organizer Stats Section */}
        <Text style={styles.sectionTitle}>Overview Statistics</Text>
        <View style={styles.statsGrid}>
          <StatCard
            icon={<Trophy size={18} color="#16A34A" />}
            label="Tournament Pools"
            value={totals.pools}
            subtext="Created by you"
          />
          <StatCard
            icon={<Layers size={18} color="#0284C7" />}
            label="Total Groups"
            value={totals.groups}
            subtext="Across all pools"
          />
          <StatCard
            icon={<Users size={18} color="#7C3AED" />}
            label="Teams Registered"
            value={totals.teams}
            subtext="Active participants"
          />
        </View>

        {/* App Info Card */}
        <Card style={styles.infoCard}>
          <Text style={styles.infoCardTitle}>About KickTable</Text>
          <Text style={styles.infoCardText}>
            KickTable is a premier tournament organization platform with circle-method round-robin scheduling, instant score updates, and live tie-breaker group tables.
          </Text>
        </Card>

        {/* Logout Button */}
        <View style={styles.logoutContainer}>
          <Button
            title="Log Out"
            onPress={() => setLogoutDialogVisible(true)}
            variant="danger"
            size="lg"
            icon={<LogOut size={18} color="#FFFFFF" />}
          />
        </View>
      </ScrollView>

      {/* Logout Confirm Dialog */}
      <ConfirmDialog
        visible={logoutDialogVisible}
        title="Confirm Log Out"
        message="Are you sure you want to log out of KickTable? You will need to sign in again to access your tournaments."
        confirmText="Log Out"
        isDestructive
        onConfirm={handleLogout}
        onCancel={() => setLogoutDialogVisible(false)}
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
    paddingVertical: 14,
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A'
  },
  content: {
    padding: 20,
    paddingBottom: 40
  },
  profileCard: {
    alignItems: 'center',
    paddingVertical: 24,
    marginBottom: 24
  },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F0FDF4',
    borderWidth: 2,
    borderColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16
  },
  profileInfo: {
    alignItems: 'center'
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A'
  },
  editIconButton: {
    padding: 4,
    backgroundColor: '#F0FDF4',
    borderRadius: 8
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  userEmail: {
    fontSize: 14,
    color: '#64748B'
  },
  editNameContainer: {
    width: '100%',
    paddingHorizontal: 12
  },
  editActionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 12
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24
  },
  infoCard: {
    marginBottom: 24,
    backgroundColor: '#F7FAF8'
  },
  infoCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6
  },
  infoCardText: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18
  },
  logoutContainer: {
    marginTop: 8
  }
});
