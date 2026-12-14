import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  collection,
  getDocs,
  query,
  orderBy,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../../api/firebase';

const DEFAULT_POSTS = [
  {
    id: 'sample-1',
    username: 'Lovely',
    avatar: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=150',
    text: 'เลิฟลี่เป็นเด็กดีมากก ไม่ชนเลย กินนมอิ่มก็นอน เลี้ยงง่ายมาก',
    image: null,
    isSample: true,
  },
  {
    id: 'sample-2',
    username: 'คอฟฟี่',
    avatar: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=150',
    text: '',
    image: 'https://images.unsplash.com/photo-1533738363-b7f9aef128ce?w=600',
    isSample: true,
  },
];

const TOP_INSET = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 48;

export default function HomeScreen({
  userId,
  newPost,
  onLogout,
  onOpenCreatePost,
  onOpenProfile,
  onOpenNotifications,
}) {
  const activeUid = userId || auth?.currentUser?.uid || null;

  const [posts, setPosts] = useState(DEFAULT_POSTS);
  const [likedPosts, setLikedPosts] = useState({ 'sample-1': true, 'sample-2': false });
  const [savedPosts, setSavedPosts] = useState({ 'sample-1': false, 'sample-2': false });
  const [refreshing, setRefreshing] = useState(false);

  // State สำหรับเมนูจุดสามจุด & โมดอลแก้ไขโพสต์
  const [selectedPostForMenu, setSelectedPostForMenu] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [editText, setEditText] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [updatingPost, setUpdatingPost] = useState(false);

  const fetchPosts = async () => {
    try {
      setRefreshing(true);
      const q = query(collection(db, 'cats'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);

      if (!snapshot.empty) {
        const fetched = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((item) => !item.status || item.status === 'approved');

        setPosts([...fetched, ...DEFAULT_POSTS]);
      } else {
        setPosts(DEFAULT_POSTS);
      }
    } catch (error) {
      console.log('Load feed posts fallback:', error?.message || error);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  useEffect(() => {
    if (!newPost?.id) return;
    setPosts((prev) => [newPost, ...prev.filter((item) => item.id !== newPost.id)]);
  }, [newPost]);

  const toggleLike = (postId) => {
    setLikedPosts((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const toggleSave = (postId) => {
    setSavedPosts((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const openEditModal = (post) => {
    setSelectedPostForMenu(null);
    setEditingPost(post);
    setEditText(post.text || post.content || post.description || '');
    setEditLocation(post.location || '');
  };

  const handleSaveEditPost = async () => {
    if (!editingPost || updatingPost) return;

    const trimmedText = editText.trim();
    const trimmedLocation = editLocation.trim();

    try {
      setUpdatingPost(true);

      if (!editingPost.isSample && editingPost.id) {
        await updateDoc(doc(db, 'cats', editingPost.id), {
          text: trimmedText,
          content: trimmedText,
          location: trimmedLocation || null,
          updatedAt: serverTimestamp(),
        });
      }

      setPosts((prev) =>
        prev.map((item) =>
          item.id === editingPost.id
            ? {
                ...item,
                text: trimmedText,
                content: trimmedText,
                location: trimmedLocation || null,
              }
            : item
        )
      );

      setEditingPost(null);
      Alert.alert('สำเร็จ', 'แก้ไขโพสต์เรียบร้อยแล้ว');
    } catch (error) {
      console.warn('Update post error:', error);
      Alert.alert('แก้ไขไม่สำเร็จ', 'ไม่สามารถบันทึกการแก้ไขโพสต์ได้');
    } finally {
      setUpdatingPost(false);
    }
  };

  const confirmDeletePost = (post) => {
    setSelectedPostForMenu(null);
    Alert.alert(
      'ยืนยันการลบโพสต์',
      'คุณต้องการลบโพสต์นี้ใช่หรือไม่? เมื่อลบแล้วจะไม่สามารถกู้คืนได้',
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: 'ลบโพสต์',
          style: 'destructive',
          onPress: async () => {
            try {
              if (!post.isSample && post.id) {
                await deleteDoc(doc(db, 'cats', post.id));
              }
              setPosts((prev) => prev.filter((item) => item.id !== post.id));
              Alert.alert('สำเร็จ', 'ลบโพสต์เรียบร้อยแล้ว');
            } catch (error) {
              console.warn('Delete post error:', error);
              Alert.alert('ลบไม่สำเร็จ', 'ไม่สามารถลบโพสต์ได้ กรุณาลองใหม่อีกครั้ง');
            }
          },
        },
      ]
    );
  };

  const renderHeaderPaw = (style, size = 24) => (
    <MaterialCommunityIcons
      name="paw"
      size={size}
      color="rgba(255, 255, 255, 0.32)"
      style={[{ position: 'absolute' }, style]}
      pointerEvents="none"
    />
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#FF83C6" barStyle="light-content" translucent />

      {/* Header Bar พร้อมลายอุ้งเท้า */}
      <View style={styles.header}>
        {renderHeaderPaw({ top: TOP_INSET - 14, left: 22, transform: [{ rotate: '-18deg' }] }, 22)}
        {renderHeaderPaw({ top: TOP_INSET + 6, left: 68, transform: [{ rotate: '12deg' }] }, 20)}
        {renderHeaderPaw({ top: TOP_INSET - 16, left: 122, transform: [{ rotate: '-12deg' }] }, 22)}
        {renderHeaderPaw({ top: TOP_INSET + 8, left: 175, transform: [{ rotate: '20deg' }] }, 20)}
        {renderHeaderPaw({ top: TOP_INSET - 14, right: 110, transform: [{ rotate: '-15deg' }] }, 22)}
        {renderHeaderPaw({ top: TOP_INSET + 6, right: 56, transform: [{ rotate: '18deg' }] }, 20)}

        <TouchableOpacity
          style={styles.headerBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.75}
        >
          <Ionicons name="menu-outline" size={26} color="#000" />
        </TouchableOpacity>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.headerBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.75}
            onPress={() => {
              if (typeof onOpenCreatePost === 'function') onOpenCreatePost();
            }}
          >
            <Ionicons name="add-circle-outline" size={28} color="#000" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.headerBtn, { marginLeft: 10 }]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.75}
            onPress={() => {
              if (typeof onOpenNotifications === 'function') onOpenNotifications();
            }}
          >
            <Ionicons name="notifications-outline" size={24} color="#000" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Feed List Container */}
      <ScrollView
        style={styles.feedContainer}
        contentContainerStyle={styles.feedContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={fetchPosts} tintColor="#FF83C6" />
        }
      >
        {posts.map((post) => {
          const postTitle =
            post.authorUsername && post.catName
              ? `${post.authorUsername} & ${post.catName}`
              : post.authorUsername || post.username || 'ผู้ใช้งาน';
          const postContent = post.text || post.content || post.description || '';
          const postImg = post.image || post.imageUrl || null;
          const postLocation = post.location || '';
          const postAvatar =
            post.avatar ||
            post.profileImage ||
            'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=150';

          const canManagePost =
            !post.isSample &&
            (post.authorId ? Boolean(activeUid && post.authorId === activeUid) : true);

          return (
            <View key={post.id} style={styles.postCard}>
              <View style={styles.postHeader}>
                <Image source={{ uri: postAvatar }} style={styles.avatar} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.username}>{postTitle}</Text>
                  {postLocation ? (
                    <View style={styles.locationRow}>
                      <Ionicons name="location-sharp" size={13} color="#FF5EB8" />
                      <Text style={styles.locationText}>{postLocation}</Text>
                    </View>
                  ) : null}
                </View>

                {canManagePost && (
                  <TouchableOpacity
                    style={styles.moreBtn}
                    onPress={() => setSelectedPostForMenu(post)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="ellipsis-vertical" size={20} color="#333333" />
                  </TouchableOpacity>
                )}
              </View>

              {postContent ? <Text style={styles.postText}>{postContent}</Text> : null}

              {postImg ? (
                <View style={styles.imageWrapper}>
                  <Image
                    source={{ uri: postImg }}
                    style={styles.postImage}
                    resizeMode="cover"
                  />
                </View>
              ) : null}

              {/* Post Actions */}
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.actionBtn}>
                  <Ionicons name="chatbubble-outline" size={22} color="#000" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionBtn}>
                  <Feather name="send" size={20} color="#000" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => toggleSave(post.id)}
                >
                  <Ionicons
                    name={savedPosts[post.id] ? 'bookmark' : 'bookmark-outline'}
                    size={22}
                    color="#000"
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => toggleLike(post.id)}
                >
                  <Ionicons
                    name={likedPosts[post.id] ? 'heart' : 'heart-outline'}
                    size={24}
                    color={likedPosts[post.id] ? '#FF0000' : '#000'}
                  />
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Bottom Navigation Bar */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navBtn}>
          <Ionicons name="home-outline" size={24} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.navBtn}>
          <Ionicons name="bookmark-outline" size={24} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.navBtn}>
          <Feather name="send" size={22} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navBtn}
          onPress={() => {
            if (typeof onOpenProfile === 'function') {
              onOpenProfile();
            }
          }}
        >
          <Ionicons name="person-outline" size={24} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Modal เมนูจุดสามจุด: แก้ไขโพสต์ / ลบโพสต์ */}
      <Modal
        visible={Boolean(selectedPostForMenu)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPostForMenu(null)}
      >
        <TouchableOpacity
          style={styles.menuBackdrop}
          activeOpacity={1}
          onPress={() => setSelectedPostForMenu(null)}
        >
          <View style={styles.menuCard} onStartShouldSetResponder={() => true}>
            <Text style={styles.menuTitle}>จัดการโพสต์</Text>

            <TouchableOpacity
              style={styles.menuOptionBtn}
              onPress={() => selectedPostForMenu && openEditModal(selectedPostForMenu)}
              activeOpacity={0.8}
            >
              <Ionicons name="create-outline" size={20} color="#1A1A1A" />
              <Text style={styles.menuOptionText}>แก้ไขโพสต์</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.menuOptionBtn, styles.deleteOptionBtn]}
              onPress={() => selectedPostForMenu && confirmDeletePost(selectedPostForMenu)}
              activeOpacity={0.8}
            >
              <Ionicons name="trash-outline" size={20} color="#C62828" />
              <Text style={[styles.menuOptionText, styles.deleteOptionText]}>ลบโพสต์</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuCancelBtn}
              onPress={() => setSelectedPostForMenu(null)}
              activeOpacity={0.8}
            >
              <Text style={styles.menuCancelText}>ยกเลิก</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal แก้ไขโพสต์ */}
      <Modal
        visible={Boolean(editingPost)}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingPost(null)}
      >
        <View style={styles.editBackdrop}>
          <View style={styles.editModalCard}>
            <View style={styles.editHeaderRow}>
              <Text style={styles.editModalTitle}>แก้ไขโพสต์</Text>
              <TouchableOpacity
                style={styles.closeEditBtn}
                onPress={() => setEditingPost(null)}
              >
                <Text style={styles.closeEditText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>ข้อความโพสต์</Text>
            <TextInput
              style={styles.editTextArea}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholder="พิมพ์ข้อความโพสต์..."
              value={editText}
              onChangeText={setEditText}
            />

            <Text style={styles.inputLabel}>สถานที่</Text>
            <TextInput
              style={styles.editLocationInput}
              placeholder="ระบุสถานที่ (ถ้ามี)"
              value={editLocation}
              onChangeText={setEditLocation}
            />

            <View style={styles.editActionsRow}>
              <TouchableOpacity
                style={styles.editCancelBtn}
                onPress={() => setEditingPost(null)}
                disabled={updatingPost}
              >
                <Text style={styles.editCancelText}>ยกเลิก</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.editSaveBtn, updatingPost && { opacity: 0.7 }]}
                onPress={handleSaveEditPost}
                disabled={updatingPost}
              >
                {updatingPost ? (
                  <ActivityIndicator size="small" color="#1A1A1A" />
                ) : (
                  <Text style={styles.editSaveText}>บันทึกการแก้ไข</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FF83C6',
  },
  header: {
    paddingTop: TOP_INSET,
    paddingBottom: 12,
    backgroundColor: '#FF83C6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    position: 'relative',
    overflow: 'hidden',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 5,
  },
  headerBtn: {
    padding: 6,
    zIndex: 5,
  },
  feedContainer: {
    flex: 1,
    backgroundColor: '#FFCBEA',
  },
  feedContent: {
    padding: 16,
    paddingBottom: 24,
  },
  postCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
  },
  username: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 3,
  },
  locationText: {
    fontSize: 12,
    color: '#FF5EB8',
    fontWeight: '500',
  },
  moreBtn: {
    padding: 4,
  },
  postText: {
    fontSize: 14,
    color: '#222',
    lineHeight: 20,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  imageWrapper: {
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
  },
  postImage: {
    width: '100%',
    height: 180,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionBtn: {
    marginRight: 16,
    padding: 2,
  },
  bottomNav: {
    height: 60,
    backgroundColor: '#FF83C6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  },
  navBtn: {
    padding: 8,
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  menuCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 14,
  },
  menuOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF3BA',
    borderWidth: 1.2,
    borderColor: '#1A1A1A',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  deleteOptionBtn: {
    backgroundColor: '#FFE5E5',
    borderColor: '#C62828',
  },
  menuOptionText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  deleteOptionText: {
    color: '#C62828',
  },
  menuCancelBtn: {
    marginTop: 2,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 14,
    backgroundColor: '#F3F3F3',
  },
  menuCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#444444',
  },
  editBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  editModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
  },
  editHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  editModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  closeEditBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF3BA',
    borderWidth: 1.2,
    borderColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeEditText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 6,
  },
  editTextArea: {
    borderWidth: 1.2,
    borderColor: '#1A1A1A',
    borderRadius: 14,
    padding: 12,
    minHeight: 100,
    fontSize: 14,
    color: '#1A1A1A',
    marginBottom: 12,
  },
  editLocationInput: {
    borderWidth: 1.2,
    borderColor: '#1A1A1A',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#1A1A1A',
    marginBottom: 16,
  },
  editActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  editCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: '#F2F2F2',
  },
  editCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#444444',
  },
  editSaveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: '#B8F3B8',
    borderWidth: 1.2,
    borderColor: '#1A1A1A',
  },
  editSaveText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
});