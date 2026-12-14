import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  Platform,
  StatusBar,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../../api/firebase';
import { COLORS } from '../../styles/colors';

const TOP_INSET = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 48;
const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=300';

export default function EditProfileScreen({
  userId,
  onBack,
  onOpenQuestion,
  onAddPet,
  onSelectPet,
}) {
  const activeUid = userId || auth?.currentUser?.uid || null;

  const [activeTab, setActiveTab] = useState('me'); // 'me' | 'myCats'
  const [avatarUri, setAvatarUri] = useState(DEFAULT_AVATAR);
  const [username, setUsername] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(auth?.currentUser?.email || '');
  const [pets, setPets] = useState([]);
  const [myPosts, setMyPosts] = useState([]);
  const [showMyPostsModal, setShowMyPostsModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadAllData = async () => {
    if (!activeUid) return;
    try {
      setLoading(true);

      // 1. ข้อมูลโปรไฟล์ผู้ใช้
      const userSnap = await getDoc(doc(db, 'users', activeUid));
      if (userSnap.exists()) {
        const data = userSnap.data();
        const authEmail = data.email || auth?.currentUser?.email || '';
        const emailPrefix = authEmail ? authEmail.split('@')[0] : '';
        setUsername(data.username || data.displayName || emailPrefix || '');
        setFirstName(data.firstName || data.name || '');
        setLastName(data.lastName || data.surname || '');
        setPhone(data.phone || data.tel || '');
        setEmail(authEmail);
        if (data.avatarUrl || data.avatar) {
          setAvatarUri(data.avatarUrl || data.avatar);
        }
      }

      // 2. รายการแมวของฉัน
      const petsSnap = await getDocs(collection(db, 'users', activeUid, 'pets'));
      setPets(petsSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

      // 3. โพสต์ของฉัน (ผูกกับ authorId)
      const postsSnap = await getDocs(collection(db, 'cats'));
      const owned = postsSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((p) => p.authorId === activeUid);
      setMyPosts(owned);
    } catch (error) {
      console.warn('Load profile data warning:', error?.message || error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [activeUid]);

  const handlePickAvatar = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('แจ้งเตือน', 'กรุณาอนุญาตการเข้าถึงคลังรูปภาพ');
        return;
      }

      const mediaTypes = ImagePicker.MediaType
        ? [ImagePicker.MediaType.Images]
        : ImagePicker.MediaTypeOptions.Images;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.length > 0) {
        setAvatarUri(result.assets[0].uri);
      }
    } catch (error) {
      console.warn('Pick avatar warning:', error);
      Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถเลือกรูปโปรไฟล์ได้');
    }
  };

  const handleSaveProfile = async () => {
    if (saving) return;
    if (!activeUid) {
      Alert.alert('แจ้งเตือน', 'ไม่พบข้อมูลผู้ใช้งาน');
      return;
    }

    const cleanUsername = username.trim().replace(/^@+/, '');
    if (!cleanUsername) {
      Alert.alert('แจ้งเตือน', 'กรุณากรอกชื่อ username สำหรับแสดงบนโพสต์');
      return;
    }

    try {
      setSaving(true);
      await setDoc(
        doc(db, 'users', activeUid),
        {
          username: cleanUsername,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          avatarUrl: avatarUri,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      setUsername(cleanUsername);
      Alert.alert('สำเร็จ', 'บันทึกโปรไฟล์ของฉันเรียบร้อยแล้ว');
    } catch (error) {
      console.warn('Save profile warning:', error?.code || error);
      Alert.alert('บันทึกไม่สำเร็จ', error.message || 'ไม่สามารถบันทึกข้อมูลโปรไฟล์ได้');
    } finally {
      setSaving(false);
    }
  };

  const renderPaw = (style, size = 24) => (
    <MaterialCommunityIcons
      name="paw"
      size={size}
      color="rgba(255, 255, 255, 0.35)"
      style={[{ position: 'absolute' }, style]}
      pointerEvents="none"
    />
  );

  return (
    <View style={styles.screen}>
      <StatusBar backgroundColor="#FF83C6" barStyle="light-content" translucent />

      {/* แถบชมพูด้านบนพร้อมลายอุ้งเท้า */}
      <View style={styles.topBar}>
        {renderPaw({ top: TOP_INSET - 16, left: 20, transform: [{ rotate: '-18deg' }] }, 26)}
        {renderPaw({ top: TOP_INSET + 6, left: 66, transform: [{ rotate: '14deg' }] }, 26)}
        {renderPaw({ top: TOP_INSET - 18, left: 118, transform: [{ rotate: '-12deg' }] }, 26)}
        {renderPaw({ top: TOP_INSET + 6, left: 168, transform: [{ rotate: '20deg' }] }, 26)}
        {renderPaw({ top: TOP_INSET - 16, left: 222, transform: [{ rotate: '-16deg' }] }, 26)}

        <View style={styles.topRightGroup}>
          {activeTab === 'myCats' && (
            <TouchableOpacity
              style={styles.addPetBtn}
              onPress={() => {
                if (typeof onAddPet === 'function') onAddPet();
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.addPetText}>เพิ่มแมว</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.backBtn}
            onPress={onBack}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.bodyScroll}
        contentContainerStyle={styles.bodyContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ปุ่มสลับแท็บ: ฉัน / แมวของฉัน */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'me' ? styles.tabActive : styles.tabInactive]}
            onPress={() => setActiveTab('me')}
            activeOpacity={0.85}
          >
            <Text style={styles.tabText}>ฉัน</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabBtn,
              activeTab === 'myCats' ? styles.tabActive : styles.tabInactive,
            ]}
            onPress={() => setActiveTab('myCats')}
            activeOpacity={0.85}
          >
            <Text style={styles.tabText}>แมวของฉัน</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#FF83C6" style={{ marginVertical: 28 }} />
        ) : activeTab === 'me' ? (
          <>
            {/* รูปโปรไฟล์วงกลม */}
            <TouchableOpacity
              style={styles.avatarWrapper}
              onPress={handlePickAvatar}
              activeOpacity={0.85}
            >
              <Image source={{ uri: avatarUri }} style={styles.avatar} />
            </TouchableOpacity>

            <View style={styles.formCard}>
              <View style={styles.pillInputRow}>
                <Text style={styles.pillLabel}>Username :</Text>
                <TextInput
                  style={styles.pillInput}
                  value={username}
                  onChangeText={setUsername}
                  placeholder="ชื่อผู้ใช้บนโพสต์"
                  autoCapitalize="none"
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.pillInputRow}>
                <Text style={styles.pillLabel}>ชื่อ :</Text>
                <TextInput
                  style={styles.pillInput}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.pillInputRow}>
                <Text style={styles.pillLabel}>นามสกุล :</Text>
                <TextInput
                  style={styles.pillInput}
                  value={lastName}
                  onChangeText={setLastName}
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.pillInputRow}>
                <Text style={styles.pillLabel}>เบอร์ (ติดต่อ) :</Text>
                <TextInput
                  style={styles.pillInput}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.pillInputRow}>
                <Text style={styles.pillLabel}>อีเมล (ติดต่อ) :</Text>
                <TextInput
                  style={styles.pillInput}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholderTextColor="#999"
                />
              </View>

              {/* ปุ่มทางลัด 2 ปุ่ม */}
              <View style={styles.actionButtonsRow}>
                <TouchableOpacity
                  style={styles.yellowActionBtn}
                  onPress={() => {
                    if (typeof onOpenQuestion === 'function') onOpenQuestion();
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.actionBtnText} numberOfLines={1}>
                    แบบสอบถามความพร้อมเลี้ยง
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.yellowActionBtn}
                  onPress={() => setShowMyPostsModal(true)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.actionBtnText} numberOfLines={1}>
                    โพสต์ของฉัน ({myPosts.length})
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* ปุ่มบันทึกโปรไฟล์ของฉัน */}
            <View style={styles.saveBtnContainer}>
              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                onPress={handleSaveProfile}
                disabled={saving}
                activeOpacity={0.85}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#1A1A1A" />
                ) : (
                  <Text style={styles.saveBtnText}>บันทึกโปรไฟล์ของฉัน</Text>
                )}
              </TouchableOpacity>
            </View>
          </>
        ) : (
          /* แท็บ: แมวของฉัน */
          <View>
            {pets.length === 0 ? (
              <View style={styles.formCard}>
                <Text style={styles.emptyCatsTitle}>ยังไม่มีข้อมูลแมวของฉัน</Text>
                <Text style={styles.emptyCatsDesc}>
                  กดปุ่ม "เพิ่มแมว" สีฟ้าด้านบนขวาเพื่อเพิ่มประวัติแมวของคุณได้เลยครับ
                </Text>
              </View>
            ) : (
              pets.map((item) => {
                const genderLabel = item.gender
                  ? item.gender.startsWith('เพศ')
                    ? item.gender
                    : `เพศ${item.gender}`
                  : null;
                const metaParts = [
                  item.age ? `${item.age} ปี` : null,
                  item.breed || null,
                  genderLabel,
                ].filter(Boolean);

                return (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.petCard}
                    onPress={() => {
                      if (typeof onSelectPet === 'function') onSelectPet(item);
                    }}
                    activeOpacity={0.85}
                  >
                    <Image
                      source={{ uri: item.imageUrl || DEFAULT_AVATAR }}
                      style={styles.petCardAvatar}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.petCardName}>{item.name || 'ไม่ระบุชื่อ'}</Text>
                      <Text style={styles.petCardMeta}>{metaParts.join('  •  ')}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}
      </ScrollView>

      {/* แถบชมพูด้านล่าง */}
      <View style={styles.bottomBar} />

      {/* Modal แสดงรายการโพสต์ของฉัน */}
      <Modal
        visible={showMyPostsModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMyPostsModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>โพสต์ของฉัน ({myPosts.length})</Text>
              <TouchableOpacity
                style={styles.closeModalBtn}
                onPress={() => setShowMyPostsModal(false)}
              >
                <Text style={styles.closeModalText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {myPosts.length === 0 ? (
                <Text style={styles.emptyCatsDesc}>คุณยังไม่มีโพสต์ในระบบ</Text>
              ) : (
                myPosts.map((p) => {
                  const headerLabel =
                    p.authorUsername && p.catName
                      ? `${p.authorUsername} & ${p.catName}`
                      : p.authorUsername || p.username || 'โพสต์ของฉัน';

                  return (
                    <View key={p.id} style={styles.myPostItem}>
                      <Text style={styles.myPostHeader}>{headerLabel}</Text>
                      {p.location ? (
                        <Text style={styles.myPostLocation}>📍 {p.location}</Text>
                      ) : null}
                      {p.text || p.content ? (
                        <Text style={styles.myPostText}>{p.text || p.content}</Text>
                      ) : null}
                      {p.imageUrl || p.image ? (
                        <Image
                          source={{ uri: p.imageUrl || p.image }}
                          style={styles.myPostImage}
                          resizeMode="cover"
                        />
                      ) : null}
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bgPink || '#FFD6EE',
  },
  topBar: {
    paddingTop: TOP_INSET,
    paddingBottom: 14,
    paddingHorizontal: 18,
    backgroundColor: '#FF83C6',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  topRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 5,
  },
  addPetBtn: {
    backgroundColor: '#5EE2FF',
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  addPetText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF3BA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bodyScroll: {
    flex: 1,
    backgroundColor: '#FFCBEA',
  },
  bodyContent: {
    paddingTop: 22,
    paddingHorizontal: 18,
    paddingBottom: 28,
  },
  tabRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 14,
    marginBottom: 20,
  },
  tabBtn: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#F7E7A6',
  },
  tabInactive: {
    backgroundColor: '#FFFFFF',
  },
  tabText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  avatarWrapper: {
    alignSelf: 'center',
    width: 118,
    height: 118,
    borderRadius: 59,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    marginBottom: 22,
    elevation: 2,
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  pillInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderWidth: 1.3,
    borderColor: '#1A1A1A',
    borderRadius: 22,
    paddingHorizontal: 16,
    marginBottom: 14,
    backgroundColor: '#FFFFFF',
  },
  pillLabel: {
    fontSize: 14,
    color: '#1A1A1A',
    fontWeight: '500',
    marginRight: 6,
  },
  pillInput: {
    flex: 1,
    fontSize: 14,
    color: '#1A1A1A',
    paddingVertical: 4,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 6,
  },
  yellowActionBtn: {
    flex: 1,
    backgroundColor: '#F7E7A6',
    borderWidth: 1.3,
    borderColor: '#1A1A1A',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  saveBtnContainer: {
    alignItems: 'flex-end',
  },
  saveBtn: {
    backgroundColor: '#B8F3B8',
    borderWidth: 1.3,
    borderColor: '#1A1A1A',
    borderRadius: 20,
    paddingHorizontal: 22,
    paddingVertical: 11,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  petCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FBF7EA',
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
  },
  petCardAvatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    marginRight: 16,
    backgroundColor: '#EAEAEA',
  },
  petCardName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  petCardMeta: {
    fontSize: 13.5,
    color: '#333333',
  },
  emptyCatsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 6,
  },
  emptyCatsDesc: {
    fontSize: 13.5,
    color: '#555555',
    lineHeight: 20,
  },
  bottomBar: {
    width: '100%',
    height: 44,
    backgroundColor: '#FF83C6',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 18,
  },
  modalSheet: {
    backgroundColor: '#FFF5FA',
    borderRadius: 22,
    padding: 18,
    maxHeight: '80%',
    borderWidth: 2,
    borderColor: '#1A1A1A',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  closeModalBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF2B2',
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeModalText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  myPostItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E6D6E0',
  },
  myPostHeader: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  myPostLocation: {
    fontSize: 12,
    color: '#FF5EB8',
    marginBottom: 4,
  },
  myPostText: {
    fontSize: 13.5,
    color: '#222222',
    marginBottom: 8,
  },
  myPostImage: {
    width: '100%',
    height: 150,
    borderRadius: 8,
  },
});