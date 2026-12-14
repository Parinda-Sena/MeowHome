import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';

import WelcomeScreen from './src/screens/User/WelcomeScreen';
import LoginScreen from './src/screens/User/LoginScreen';
import RegisterScreen from './src/screens/User/RegisterScreen';
import QuestionScreen from './src/screens/User/QuestionScreen';
import HomeScreen from './src/screens/User/HomeScreen';
import PostesScreen from './src/screens/User/PostesScreen';
import DashboardScreen from './src/screens/Admin/DashboardScreen';
import EditProfileScreen from './src/screens/User/EditProfileScreen';
import HistoryCatScreen from './src/screens/User/HistoryCatScreen';
import NotificationsScreen from './src/screens/User/NotificationsScreen';

export default function App() {
  const [currentPage, setCurrentPage] = useState('welcome');
  const [currentUserId, setCurrentUserId] = useState(null);
  const [userRole, setUserRole] = useState('user');
  const [latestPost, setLatestPost] = useState(null);
  const [questionFromProfile, setQuestionFromProfile] = useState(false);
  const [selectedPet, setSelectedPet] = useState(null);
  const [isAddingPet, setIsAddingPet] = useState(false);

  const handleLogout = () => {
    setCurrentUserId(null);
    setUserRole('user');
    setLatestPost(null);
    setQuestionFromProfile(false);
    setSelectedPet(null);
    setIsAddingPet(false);
    setCurrentPage('welcome');
  };

  return (
    <View style={styles.container}>
      {/* หน้า Welcome */}
      {currentPage === 'welcome' && (
        <WelcomeScreen
          onNavigateToLogin={() => setCurrentPage('login')}
          onNavigateToRegister={() => setCurrentPage('register')}
        />
      )}

      {/* หน้า Login */}
      {currentPage === 'login' && (
        <LoginScreen
          onClose={() => setCurrentPage('welcome')}
          onLoginSuccess={({ user, role, isAdmin }) => {
            setCurrentUserId(user?.uid || null);
            setUserRole(role || (isAdmin ? 'admin' : 'user'));
            setCurrentPage(isAdmin ? 'admin' : 'home');
          }}
        />
      )}

      {/* หน้า Register (สมัครสมาชิก) */}
      {currentPage === 'register' && (
        <RegisterScreen
          onClose={() => setCurrentPage('welcome')}
          onRegisterSuccess={(newUserId) => {
            setCurrentUserId(newUserId);
            setQuestionFromProfile(false);
            setCurrentPage('question');
          }}
          onNavigateToLogin={() => setCurrentPage('login')}
        />
      )}

      {/* หน้า แบบสอบถาม (QuestionScreen) */}
      {currentPage === 'question' && (
        <QuestionScreen
          userId={currentUserId}
          mode={questionFromProfile ? 'profile' : 'register'}
          onBack={() =>
            setCurrentPage(questionFromProfile ? 'profile' : 'register')
          }
          onSaveSuccess={() => setCurrentPage('profile')}
          onNavigateToLogin={() => setCurrentPage('login')}
        />
      )}

      {/* หน้า Home (ผู้ใช้ทั่วไป) */}
      {currentPage === 'home' && (
        <HomeScreen
          userId={currentUserId}
          newPost={latestPost}
          onLogout={handleLogout}
          onOpenCreatePost={() => setCurrentPage('postes')}
          onOpenProfile={() => setCurrentPage('profile')}
          onOpenNotifications={() => setCurrentPage('notifications')}
        />
      )}

      {/* หน้าสร้างโพสต์ (PostesScreen) */}
      {currentPage === 'postes' && (
        <PostesScreen
          userId={currentUserId}
          onBack={() => setCurrentPage('home')}
          onPostSuccess={(createdPost) => {
            if (createdPost) {
              setLatestPost(createdPost);
            }
            setCurrentPage('home');
          }}
        />
      )}

      {/* หน้าโปรไฟล์ผู้ใช้ (EditProfileScreen) */}
      {currentPage === 'profile' && (
        <EditProfileScreen
          userId={currentUserId}
          onBack={() => setCurrentPage('home')}
          onOpenQuestion={() => {
            setQuestionFromProfile(true);
            setCurrentPage('question');
          }}
          onAddPet={() => {
            setSelectedPet(null);
            setIsAddingPet(true);
            setCurrentPage('history-cat');
          }}
          onSelectPet={(pet) => {
            setSelectedPet(pet);
            setIsAddingPet(false);
            setCurrentPage('history-cat');
          }}
        />
      )}

      {/* หน้าประวัติแมว (HistoryCatScreen) */}
      {currentPage === 'history-cat' && (
        <HistoryCatScreen
          userId={currentUserId}
          petId={selectedPet?.id || null}
          initialPet={selectedPet}
          selectedPet={selectedPet}
          isNew={isAddingPet}
          onBack={() => {
            setSelectedPet(null);
            setIsAddingPet(false);
            setCurrentPage('profile');
          }}
          onSaved={() => {
            setSelectedPet(null);
            setIsAddingPet(false);
            setCurrentPage('profile');
          }}
        />
      )}

      {/* หน้าแจ้งเตือน (NotificationsScreen) */}
      {currentPage === 'notifications' && (
        <NotificationsScreen
          userId={currentUserId}
          onBack={() => setCurrentPage('home')}
        />
      )}

      {/* หน้า Admin Dashboard (แอดมิน) */}
      {currentPage === 'admin' && (
        <DashboardScreen
          userId={currentUserId}
          role={userRole}
          onLogout={handleLogout}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
