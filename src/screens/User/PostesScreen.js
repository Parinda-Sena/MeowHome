import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  ScrollView,
  Modal,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  addDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import { COLORS } from '../../styles/colors';
import { auth, db } from '../../api/firebase';

export default function PostesScreen({ onBack, onPostSuccess, userId, currentUser }) {
  const [resolvedUid, setResolvedUid] = useState(
    userId || currentUser?.uid || auth?.currentUser?.uid || null
  );

  useEffect(() => {
    const directUid = userId || currentUser?.uid || auth?.currentUser?.uid || null;
    if (directUid) {
      setResolvedUid(directUid);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser?.uid) {
        setResolvedUid(fbUser.uid);
      }
    });

    return () => unsubscribe();
  }, [userId, currentUser]);

  const [userUsername, setUserUsername] = useState('ผู้ใช้งาน');
  const [userAvatar, setUserAvatar] = useState(null);
  const [myPets, setMyPets] = useState([]);
  const [selectedPet, setSelectedPet] = useState(null);

  const [content, setContent] = useState('');
  const [mediaUri, setMediaUri] = useState(null);
  const [mediaType, setMediaType] = useState('image');
  const [location, setLocation] = useState('');
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [locationInput, setLocationInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // ดึง username จากฐานข้อมูล users/{uid} และรายชื่อแมวจาก users/{uid}/pets
  useEffect(() => {
    const fetchUserAndPets = async () => {
      if (!resolvedUid) return;
      try {
        const userSnap = await getDoc(doc(db, 'users', resolvedUid));
        if (userSnap.exists()) {
          const u = userSnap.data();
          const emailPrefix = u.email ? u.email.split('@')[0] : '';
          const authEmailPrefix = auth?.currentUser?.email
            ? auth.currentUser.email.split('@')[0]
            : '';
          const rawUsername =
            u.username ||
            u.userName ||
            emailPrefix ||
            authEmailPrefix ||
            'ผู้ใช้งาน';
          setUserUsername(String(rawUsername).trim());

          if (u.avatarUrl || u.avatar) {
            setUserAvatar(u.avatarUrl || u.avatar);
          }
        } else if (auth?.currentUser?.email) {
          setUserUsername(auth.currentUser.email.split('@')[0]);
        }

        const petsSnap = await getDocs(collection(db, 'users', resolvedUid, 'pets'));
        const petList = petsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setMyPets(petList);
        if (petList.length > 0) {
          setSelectedPet(petList[0]);
        } else {
          setSelectedPet(null);
        }
      } catch (error) {
        console.warn('Load user & pets for post warning:', error?.message || error);
      }
    };

    fetchUserAndPets();
  }, [resolvedUid]);

  const combinedHeaderName = selectedPet?.name
    ? `${userUsername} & ${selectedPet.name}`
    : userUsername;

  const handlePickMedia = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('แจ้งเตือน', 'กรุณาอนุญาตการเข้าถึงคลังรูปภาพ/วิดีโอ');
        return;
      }

      const mediaTypes = ImagePicker.MediaType
        ? [ImagePicker.MediaType.Images, ImagePicker.MediaType.Videos]
        : ImagePicker.MediaTypeOptions.All;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setMediaUri(asset.uri);
        setMediaType(asset.type === 'video' ? 'video' : 'image');
      }
    } catch (error) {
      console.warn('Pick media warning:', error);
      Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถเลือกรูปภาพหรือวิดีโอได้');
    }
  };

  const handleSaveLocation = () => {
    setLocation(locationInput.trim());
    setLocationModalVisible(false);
  };

  const handleCreatePost = async () => {
    if (submitting) return;

    const trimmedContent = content.trim();
    if (!trimmedContent && !mediaUri && !location.trim()) {
      Alert.alert('แจ้งเตือน', 'กรุณาพิมพ์ข้อความ เลือกรูปภาพ/วิดีโอ หรือเพิ่มสถานที่ก่อนโพสต์');
      return;
    }

    try {
      setSubmitting(true);

      const newPostData = {
        content: trimmedContent,
        text: trimmedContent,
        imageUrl: mediaUri || null,
        image: mediaUri || null,
        mediaType: mediaUri ? mediaType : null,
        location: location.trim() || null,
        authorId: resolvedUid,
        authorUsername: userUsername,
        catId: selectedPet?.id || null,
        catName: selectedPet?.name || null,
        username: combinedHeaderName,
        avatar: userAvatar || null,
        status: 'approved',
        likes: 0,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'cats'), newPostData);

      const createdPost = {
        id: docRef.id,
        ...newPostData,
        createdAt: new Date(),
      };

      setContent('');
      setMediaUri(null);
      setLocation('');

      Alert.alert('สำเร็จ', 'เผยแพร่โพสต์เรียบร้อยแล้ว', [
        {
          text: 'ตกลง',
          onPress: () => {
            if (typeof onPostSuccess === 'function') {
              onPostSuccess(createdPost);
            } else if (typeof onBack === 'function') {
              onBack();
            }
          },
        },
      ]);
    } catch (error) {
      console.warn('Create post warning:', error?.code || error);
      Alert.alert('โพสต์ไม่สำเร็จ', error.message || 'ไม่สามารถบันทึกโพสต์ลงระบบได้');
    } finally {
      setSubmitting(false);
    }
  };

  const renderPaw = (style, size = 24) => (
    <MaterialCommunityIcons
      name="paw"
      size={size}
      color="rgba(255, 255, 255, 0.35)"
      style={[styles.pawBase, style]}
      pointerEvents="none"
    />
  );

  return (
    <View style={styles.screen}>
      {/* แถบชมพูด้านบนพร้อมลายอุ้งเท้า */}
      <View style={styles.topBar}>
        {renderPaw({ top: 10, left: 26, transform: [{ rotate: '-20deg' }] }, 26)}
        {renderPaw({ top: 38, left: 66, transform: [{ rotate: '12deg' }] }, 28)}
        {renderPaw({ top: 8, left: 108, transform: [{ rotate: '-12deg' }] }, 26)}
        {renderPaw({ top: 36, left: 150, transform: [{ rotate: '22deg' }] }, 28)}
        {renderPaw({ top: 10, left: 192, transform: [{ rotate: '-18deg' }] }, 26)}
        {renderPaw({ top: 38, right: 92, transform: [{ rotate: '15deg' }] }, 28)}
        {renderPaw({ top: 12, right: 34, transform: [{ rotate: '-22deg' }] }, 26)}
      </View>

      {/* พื้นที่การ์ดหลักสีขาว */}
      <ScrollView
        style={styles.bodyScroll}
        contentContainerStyle={styles.bodyContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* แถวหัวข้อ */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={onBack}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>New Post</Text>

          <TouchableOpacity
            style={[styles.postButton, submitting && { opacity: 0.7 }]}
            onPress={handleCreatePost}
            disabled={submitting}
            activeOpacity={0.8}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.postButtonText}>Post</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* อวตาร์คู่ + username & ชื่อแมว */}
        <View style={styles.authorRow}>
          <View style={styles.avatarStack}>
            <Image
              source={userAvatar ? { uri: userAvatar } : require('../../asset/logo.png')}
              style={styles.avatarLeft}
              resizeMode="cover"
            />
            <Image
              source={
                selectedPet?.imageUrl
                  ? { uri: selectedPet.imageUrl }
                  : require('../../asset/logo.png')
              }
              style={styles.avatarRight}
              resizeMode="cover"
            />
          </View>
          <Text style={styles.authorName}>{combinedHeaderName}</Text>
        </View>

        {/* แถบเลือกชื่อแมวที่เพิ่มไว้ */}
        {myPets.length > 0 && (
          <View style={styles.petSelectorSection}>
            <Text style={styles.petSelectorLabel}>เลือกแมวที่ต้องการโพสต์คู่กัน:</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.petChipList}
            >
              {myPets.map((petItem) => {
                const isSelected = selectedPet?.id === petItem.id;
                return (
                  <TouchableOpacity
                    key={petItem.id}
                    style={[styles.petChip, isSelected && styles.petChipActive]}
                    onPress={() => setSelectedPet(petItem)}
                  >
                    <Text
                      style={[
                        styles.petChipText,
                        isSelected && styles.petChipTextActive,
                      ]}
                    >
                      🐾 {petItem.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* กล่องกรอกข้อความ */}
        <TextInput
          style={styles.textArea}
          placeholder="คุณกำลังคิดอะไรอยู่"
          placeholderTextColor="#9E9E9E"
          multiline
          textAlignVertical="top"
          value={content}
          onChangeText={setContent}
        />

        {/* แสดงพรีวิวรูปภาพ/วิดีโอที่เลือก */}
        {mediaUri && (
          <View style={styles.previewBox}>
            <Image
              source={{ uri: mediaUri }}
              style={styles.previewImage}
              resizeMode="cover"
            />
            {mediaType === 'video' && (
              <View style={styles.videoBadge}>
                <Ionicons name="videocam" size={14} color="#FFFFFF" />
                <Text style={styles.videoBadgeText}>วิดีโอ</Text>
              </View>
            )}
            <TouchableOpacity
              style={styles.removeBadgeBtn}
              onPress={() => setMediaUri(null)}
              activeOpacity={0.8}
            >
              <Ionicons name="close" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}

        {/* แสดงป้ายสถานที่ที่เลือก */}
        {!!location && (
          <View style={styles.locationChip}>
            <Ionicons name="location-sharp" size={16} color="#FF5EB8" />
            <Text style={styles.locationChipText}>{location}</Text>
            <TouchableOpacity
              onPress={() => setLocation('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close-circle" size={18} color="#888888" />
            </TouchableOpacity>
          </View>
        )}

        {/* ปุ่ม รูปภาพ / วิดีโอ */}
        <TouchableOpacity
          style={styles.actionRow}
          onPress={handlePickMedia}
          activeOpacity={0.75}
        >
          <Ionicons name="images-outline" size={28} color="#1A1A1A" />
          <Text style={styles.actionText}>รูปภาพ / วิดีโอ</Text>
        </TouchableOpacity>

        {/* ปุ่ม เพิ่มสถานที่ */}
        <TouchableOpacity
          style={styles.actionRow}
          onPress={() => {
            setLocationInput(location);
            setLocationModalVisible(true);
          }}
          activeOpacity={0.75}
        >
          <Ionicons name="location-outline" size={28} color="#1A1A1A" />
          <Text style={styles.actionText}>เพิ่มสถานที่</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* แถบชมพูด้านล่าง */}
      <View style={styles.bottomBar} />

      {/* Modal กรอกชื่อสถานที่ */}
      <Modal
        visible={locationModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLocationModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>เพิ่มสถานที่</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="เช่น คาเฟ่แมวกำแพงแสน, บ้านน้องเหมียว"
              placeholderTextColor="#B8A9B4"
              value={locationInput}
              onChangeText={setLocationInput}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setLocationModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveLocation}
              >
                <Text style={styles.modalSaveText}>บันทึก</Text>
              </TouchableOpacity>
            </View>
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
    width: '100%',
    height: 82,
    backgroundColor: COLORS.headerPink || '#FF85CE',
    position: 'relative',
    overflow: 'hidden',
  },
  bottomBar: {
    width: '100%',
    height: 44,
    backgroundColor: COLORS.headerPink || '#FF85CE',
  },
  pawBase: {
    position: 'absolute',
  },
  bodyScroll: {
    flex: 1,
    backgroundColor: COLORS.white || '#FFFFFF',
  },
  bodyContent: {
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF3BA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  postButton: {
    backgroundColor: '#FF83C6',
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
    borderRadius: 20,
    paddingHorizontal: 22,
    paddingVertical: 7,
    minWidth: 78,
    alignItems: 'center',
  },
  postButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarLeft: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F7EFE6',
  },
  avatarRight: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginLeft: -14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#FFF3BA',
  },
  authorName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1A1A1A',
    flex: 1,
  },
  petSelectorSection: {
    marginBottom: 14,
  },
  petSelectorLabel: {
    fontSize: 12.5,
    color: '#666666',
    marginBottom: 6,
  },
  petChipList: {
    gap: 8,
  },
  petChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: '#1A1A1A',
    backgroundColor: '#FFFFFF',
  },
  petChipActive: {
    backgroundColor: '#FFF3BA',
  },
  petChipText: {
    fontSize: 13,
    color: '#333333',
  },
  petChipTextActive: {
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  textArea: {
    width: '100%',
    minHeight: 145,
    borderWidth: 1.3,
    borderColor: '#1A1A1A',
    borderRadius: 26,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 14,
    fontSize: 15,
    color: '#1A1A1A',
    backgroundColor: '#FFFFFF',
    marginBottom: 18,
  },
  previewBox: {
    position: 'relative',
    width: '100%',
    height: 180,
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  videoBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  videoBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    marginLeft: 4,
  },
  removeBadgeBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  locationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FFF0F8',
    borderWidth: 1,
    borderColor: '#FFB6DF',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 14,
    gap: 6,
  },
  locationChipText: {
    fontSize: 13.5,
    color: '#1A1A1A',
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 14,
  },
  actionText: {
    fontSize: 15.5,
    color: '#6E6E6E',
    fontWeight: '500',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  modalInput: {
    borderWidth: 1.2,
    borderColor: '#1A1A1A',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14.5,
    color: '#1A1A1A',
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 16,
    backgroundColor: '#F2F2F2',
  },
  modalCancelText: {
    color: '#444444',
    fontWeight: '600',
  },
  modalSaveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 16,
    backgroundColor: '#FF83C6',
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});