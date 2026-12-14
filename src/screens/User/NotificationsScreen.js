import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  Platform,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { auth, db } from '../../api/firebase';
import { COLORS } from '../../styles/colors';

const TOP_INSET = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 48;

const DEFAULT_GENERAL_NOTIFICATIONS = [
  {
    id: 'gen-today-1',
    group: 'today',
    actorName: 'เลิฟแคท',
    message: 'เริ่มติดตามคุณ',
    avatar: 'https://images.unsplash.com/photo-1513245543132-31f507417b26?w=200',
  },
  {
    id: 'gen-today-2',
    group: 'today',
    actorName: 'เจนนี่',
    message: 'เริ่มติดตามคุณ',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200',
  },
  {
    id: 'gen-yesterday-1',
    group: 'yesterday',
    actorName: 'จัสมิน',
    message: 'กดใจโพสของคุณ',
    avatar: 'https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=200',
  },
  {
    id: 'gen-yesterday-2',
    group: 'yesterday',
    actorName: 'ซูซี่',
    message: 'คอมเม้นโพสของคุณ',
    avatar: 'https://images.unsplash.com/photo-1543852786-1cf6624b9987?w=200',
  },
];

const DEFAULT_REQUEST_NOTIFICATIONS = [
  {
    id: 'req-today-1',
    group: 'today',
    actorName: 'โรซ่า',
    message: 'ส่งคำขอรับเลี้ยงแมวถึงคุณ',
    avatar: 'https://images.unsplash.com/photo-1513245543132-31f507417b26?w=200',
  },
  {
    id: 'req-today-2',
    group: 'today',
    actorName: 'ญาญ่า',
    message: 'ยอมรับคำขอรับเลี้ยงแมวของคุณแล้ว',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200',
  },
  {
    id: 'req-yesterday-1',
    group: 'yesterday',
    actorName: 'อินทิรา',
    message: 'ส่งคำขอรับเลี้ยงแมวถึงคุณ',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
  },
  {
    id: 'req-yesterday-2',
    group: 'yesterday',
    actorName: 'พิมพ์',
    message: 'ส่งคำขอรับเลี้ยงแมวถึงคุณ',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200',
  },
];

export default function NotificationsScreen({ userId, onBack }) {
  const activeUid = userId || auth?.currentUser?.uid || null;

  const [activeTab, setActiveTab] = useState('general'); // 'general' | 'requests'
  const [generalItems, setGeneralItems] = useState(DEFAULT_GENERAL_NOTIFICATIONS);
  const [requestItems, setRequestItems] = useState(DEFAULT_REQUEST_NOTIFICATIONS);
  const [refreshing, setRefreshing] = useState(false);

  const classifyGroup = (item) => {
    if (item.group === 'today' || item.group === 'yesterday') return item.group;
    const rawDate = item.createdAt?.toDate ? item.createdAt.toDate() : null;
    if (!rawDate) return 'today';
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return rawDate.getTime() >= startOfToday ? 'today' : 'yesterday';
  };

  const fetchNotifications = async () => {
    try {
      setRefreshing(true);
      if (!activeUid) return;

      const q = query(
        collection(db, 'users', activeUid, 'notifications'),
        orderBy('createdAt', 'desc')
      );
      const snap = await getDocs(q);

      if (!snap.empty) {
        const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const groupedGeneral = docs
          .filter((d) => d.category !== 'request')
          .map((d) => ({ ...d, group: classifyGroup(d) }));
        const groupedRequests = docs
          .filter((d) => d.category === 'request')
          .map((d) => ({ ...d, group: classifyGroup(d) }));

        if (groupedGeneral.length > 0) {
          setGeneralItems([...groupedGeneral, ...DEFAULT_GENERAL_NOTIFICATIONS]);
        }
        if (groupedRequests.length > 0) {
          setRequestItems([...groupedRequests, ...DEFAULT_REQUEST_NOTIFICATIONS]);
        }
      }
    } catch (error) {
      console.log('Load notifications fallback:', error?.message || error);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [activeUid]);

  const currentList = activeTab === 'general' ? generalItems : requestItems;
  const todayList = currentList.filter((item) => item.group === 'today');
  const yesterdayList = currentList.filter((item) => item.group !== 'today');

  const renderPaw = (style, size = 24) => (
    <MaterialCommunityIcons
      name="paw"
      size={size}
      color="rgba(255, 255, 255, 0.35)"
      style={[{ position: 'absolute' }, style]}
      pointerEvents="none"
    />
  );

  const renderNotiCard = (item) => (
    <View key={item.id} style={styles.notiCard}>
      <Image
        source={{
          uri:
            item.avatar ||
            'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=200',
        }}
        style={styles.notiAvatar}
      />
      <View style={styles.notiTextCol}>
        <Text style={styles.actorName} numberOfLines={1}>
          {item.actorName || 'ผู้ใช้งาน'}
        </Text>
        <Text style={styles.notiMessage} numberOfLines={2}>
          {item.message || ''}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar backgroundColor="#FF83C6" barStyle="light-content" translucent />

      {/* แถบชมพูด้านบนพร้อมลายอุ้งเท้า */}
      <View style={styles.topBar}>
        {renderPaw({ top: TOP_INSET - 16, left: 48, transform: [{ rotate: '-18deg' }] }, 26)}
        {renderPaw({ top: TOP_INSET + 6, left: 96, transform: [{ rotate: '14deg' }] }, 26)}
        {renderPaw({ top: TOP_INSET - 18, left: 152, transform: [{ rotate: '-12deg' }] }, 26)}
        {renderPaw({ top: TOP_INSET + 6, left: 204, transform: [{ rotate: '20deg' }] }, 26)}
        {renderPaw({ top: TOP_INSET - 16, right: 96, transform: [{ rotate: '-16deg' }] }, 26)}

        <TouchableOpacity
          style={styles.menuBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.75}
        >
          <Ionicons name="menu-outline" size={26} color="#1A1A1A" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.backBtn}
          onPress={onBack}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
        </TouchableOpacity>
      </View>

      {/* พื้นที่หลักชมพูอ่อนและแผ่นการ์ดสีขาวโค้ง */}
      <ScrollView
        style={styles.bodyScroll}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={fetchNotifications}
            tintColor="#FF83C6"
          />
        }
      >
        <View style={styles.whiteSheet}>
          {/* ป้ายหัวข้อ Notification */}
          <View style={styles.titlePill}>
            <Text style={styles.titleText}>Notification</Text>
          </View>

          {/* แท็บสลับ ทั่วไป / คำขอและประกาศ */}
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[
                styles.tabBtn,
                styles.tabGeneral,
                activeTab === 'general' ? styles.tabActive : styles.tabInactive,
              ]}
              onPress={() => setActiveTab('general')}
              activeOpacity={0.85}
            >
              <Text style={styles.tabText}>ทั่วไป</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabBtn,
                styles.tabRequests,
                activeTab === 'requests' ? styles.tabActive : styles.tabInactive,
              ]}
              onPress={() => setActiveTab('requests')}
              activeOpacity={0.85}
            >
              <Text style={styles.tabText}>คำขอและประกาศ</Text>
            </TouchableOpacity>
          </View>

          {/* หมวดวันนี้ */}
          {todayList.length > 0 && (
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionHeading}>วันนี้</Text>
              {todayList.map(renderNotiCard)}
            </View>
          )}

          {/* หมวดเมื่อวาน */}
          {yesterdayList.length > 0 && (
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionHeading}>เมื่อวาน</Text>
              {yesterdayList.map(renderNotiCard)}
            </View>
          )}
        </View>
      </ScrollView>

      {/* แถบชมพูด้านล่าง */}
      <View style={styles.bottomBar} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bgPink || '#FFCBEA',
  },
  topBar: {
    paddingTop: TOP_INSET,
    paddingBottom: 14,
    paddingHorizontal: 18,
    backgroundColor: '#FF83C6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  menuBtn: {
    padding: 4,
    zIndex: 5,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF3BA',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  bodyScroll: {
    flex: 1,
    backgroundColor: '#FFCBEA',
  },
  bodyContent: {
    paddingTop: 18,
    paddingHorizontal: 14,
    paddingBottom: 24,
  },
  whiteSheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingTop: 22,
    paddingBottom: 24,
    paddingHorizontal: 14,
  },
  titlePill: {
    alignSelf: 'center',
    backgroundColor: '#F7E7A6',
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
    borderRadius: 16,
    paddingHorizontal: 28,
    paddingVertical: 8,
    marginBottom: 20,
  },
  titleText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 22,
  },
  tabBtn: {
    height: 38,
    borderRadius: 19,
    borderWidth: 1.3,
    borderColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  tabGeneral: {
    minWidth: 92,
  },
  tabRequests: {
    flex: 1,
  },
  tabActive: {
    backgroundColor: '#F7E7A6',
  },
  tabInactive: {
    backgroundColor: '#FFFFFF',
  },
  tabText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  sectionBlock: {
    marginBottom: 14,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  notiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFABE0',
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  notiAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 14,
    backgroundColor: '#F2F2F2',
  },
  notiTextCol: {
    flex: 1,
  },
  actorName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 3,
  },
  notiMessage: {
    fontSize: 13.5,
    color: '#1A1A1A',
  },
  bottomBar: {
    width: '100%',
    height: 44,
    backgroundColor: '#FF83C6',
  },
});