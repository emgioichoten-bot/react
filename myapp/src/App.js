import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { RefreshCcw, Home, Zap, Info, ArrowRight, Loader, Volume2, ArrowLeft, Check, X, ClipboardList, BookOpen } from 'lucide-react'; 

// FIREBASE IMPORTS
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken } from 'firebase/auth';
import { getFirestore, collection, query, onSnapshot, doc, setDoc, getDocs, updateDoc } from "firebase/firestore";

const __app_id = 'default-app-id';
const __firebase_config = '{}';
const __initial_auth_token = null;

// GLOBAL CANVAS VARIABLES (MANDATORY TO USE)
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
// SỬA LỖI: Đảm bảo sử dụng __firebase_config để parse JSON
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

// Dữ liệu mẫu (Giữ nguyên)
const staticVocabularyData = [
  // =========================================================
  // A1/A2 (Cơ bản)
  // =========================================================
  // A1: Chào hỏi, Giới thiệu bản thân
  { word: 'Hello', phonetic: '/həˈloʊ/', meaning: 'Xin chào', example: 'Hello, how are you?', exampleVn: 'Chào, bạn khỏe không?', mastered: false, level: 'A1/A2', topic: 'Chào hỏi' },
  { word: 'Name', phonetic: '/neɪm/', meaning: 'Tên', example: 'My name is John.', exampleVn: 'Tên tôi là John.', mastered: true, level: 'A1/A2', topic: 'Giới thiệu bản thân' },
  // A1: Gia đình
  { word: 'Mother', phonetic: '/ˈmʌð.ər/', meaning: 'Mẹ', example: 'My mother is a teacher.', exampleVn: 'Mẹ tôi là giáo viên.', mastered: false, level: 'A1/A2', topic: 'Gia đình' },
  { word: 'Father', phonetic: '/ˈfɑːð.ər/', meaning: 'Cha', example: 'My father is an engineer.', exampleVn: 'Cha tôi là kỹ sư.', mastered: true, level: 'A1/A2', topic: 'Gia đình' },
  // A1: Số đếm
  { word: 'Zero', phonetic: '/ˈzɪə.roʊ/', meaning: 'Số 0', example: 'The score was zero to zero.', exampleVn: 'Tỉ số là 0 đều.', mastered: true, level: 'A1/A2', topic: 'Số đếm' },
  { word: 'One', phonetic: '/wʌn/', meaning: 'Số 1', example: 'I have one apple.', exampleVn: 'Tôi có một quả táo.', mastered: false, level: 'A1/A2', topic: 'Số đếm' },
  // A1: Màu sắc
  { word: 'Blue', phonetic: '/bluː/', meaning: 'Màu xanh dương', example: 'The sky is blue today.', exampleVn: 'Hôm nay bầu trời màu xanh dương.', mastered: false, level: 'A1/A2', topic: 'Màu sắc' },
  { word: 'Red', phonetic: '/red/', meaning: 'Màu đỏ', example: 'She wears a red dress.', exampleVn: 'Cô ấy mặc một chiếc váy đỏ.', mastered: true, level: 'A1/A2', topic: 'Màu sắc' },
  // A1: Thời gian (Days, Months)
  { word: 'Monday', phonetic: '/ˈmʌn.deɪ/', meaning: 'Thứ Hai', example: 'I start work on Monday.', exampleVn: 'Tôi bắt đầu làm việc vào Thứ Hai.', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'January', phonetic: '/ˈdʒæn.ju.ə.ri/', meaning: 'Tháng Một', example: 'My birthday is in January.', exampleVn: 'Sinh nhật tôi là vào Tháng Một.', mastered: true, level: 'A1/A2', topic: 'Thời gian' },
  // A1: Thời tiết (Weather)
  { word: 'Sunny', phonetic: '/ˈsʌn.i/', meaning: 'Nắng', example: 'It is a sunny day.', exampleVn: 'Hôm nay là một ngày nắng.', mastered: false, level: 'A1/A2', topic: 'Thời tiết' },
  // A1: Đồ ăn & Đồ uống
  { word: 'Water', phonetic: '/ˈwɔː.tər/', meaning: 'Nước', example: 'I need a glass of water.', exampleVn: 'Tôi cần một cốc nước.', mastered: true, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Pizza', phonetic: '/ˈpiːt.sə/', meaning: 'Bánh pizza', example: 'We ordered a large pizza.', exampleVn: 'Chúng tôi đã gọi một chiếc pizza lớn.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  // A1: Nhà cửa (House & Home)
  { word: 'Kitchen', phonetic: '/ˈkɪtʃ.ɪn/', meaning: 'Nhà bếp', example: 'She is cooking in the kitchen.', exampleVn: 'Cô ấy đang nấu ăn trong nhà bếp.', mastered: true, level: 'A1/A2', topic: 'Nhà cửa' },

  // A2: Công việc & Nghề nghiệp
  { word: 'Engineer', phonetic: '/ˌen.dʒɪˈnɪər/', meaning: 'Kỹ sư', example: 'She works as a software engineer.', exampleVn: 'Cô ấy làm kỹ sư phần mềm.', mastered: false, level: 'A1/A2', topic: 'Công việc & Nghề nghiệp' },
  { word: 'Doctor', phonetic: '/ˈdɒk.tər/', meaning: 'Bác sĩ', example: 'The doctor is very busy today.', exampleVn: 'Bác sĩ rất bận hôm nay.', mastered: true, level: 'A1/A2', topic: 'Công việc & Nghề nghiệp' },
  // A2: Du lịch & Phương tiện giao thông
  { word: 'Train', phonetic: '/treɪn/', meaning: 'Tàu hỏa', example: 'I take the train to work.', exampleVn: 'Tôi đi tàu hỏa đi làm.', mastered: false, level: 'A1/A2', topic: 'Du lịch & Phương tiện giao thông' },
  { word: 'Airport', phonetic: '/ˈeə.pɔːt/', meaning: 'Sân bay', example: 'We will meet at the airport.', exampleVn: 'Chúng ta sẽ gặp nhau ở sân bay.', mastered: false, level: 'A1/A2', topic: 'Du lịch & Phương tiện giao thông' },
  // A2: Mua sắm
  { word: 'Price', phonetic: '/praɪs/', meaning: 'Giá cả', example: 'What is the price of this shirt?', exampleVn: 'Giá của chiếc áo này là bao nhiêu?', mastered: true, level: 'A1/A2', topic: 'Mua sắm' },
  // A2: Sở thích & Giải trí
  { word: 'Hobby', phonetic: '/ˈhɒb.i/', meaning: 'Sở thích', example: 'My hobby is reading books.', exampleVn: 'Sở thích của tôi là đọc sách.', mastered: false, level: 'A1/A2', topic: 'Sở thích & Giải trí' },
  // A2: Sức khỏe & Cơ thể
  { word: 'Headache', phonetic: '/ˈhed.eɪk/', meaning: 'Đau đầu', example: 'I have a terrible headache.', exampleVn: 'Tôi bị đau đầu khủng khiếp.', mastered: false, level: 'A1/A2', topic: 'Sức khỏe & Cơ thể' },
  // A2: Mô tả người & vật
  { word: 'Tall', phonetic: '/tɔːl/', meaning: 'Cao', example: 'He is a tall person.', exampleVn: 'Anh ấy là một người cao.', mastered: true, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Short', phonetic: '/ʃɔːrt/', meaning: 'Ngắn, thấp', example: 'The path was short but steep.', exampleVn: 'Con đường ngắn nhưng dốc.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  // A2: Trường học
  { word: 'Subject', phonetic: '/ˈsʌb.dʒekt/', meaning: 'Môn học', example: 'Math is my favorite subject.', exampleVn: 'Toán là môn học yêu thích của tôi.', mastered: false, level: 'A1/A2', topic: 'Trường học' },

  // =========================================================
  // BỔ SUNG THÊM TỪ A1/A2
  // =========================================================
  { word: 'Brother', phonetic: '/ˈbrʌð.ər/', meaning: 'Anh/em trai', example: 'I have one brother.', exampleVn: 'Tôi có một người anh trai.', mastered: false, level: 'A1/A2', topic: 'Gia đình' },
  { word: 'Sister', phonetic: '/ˈsɪs.tər/', meaning: 'Chị/em gái', example: 'She is my sister.', exampleVn: 'Cô ấy là em gái tôi.', mastered: false, level: 'A1/A2', topic: 'Gia đình' },
  { word: 'Two', phonetic: '/tuː/', meaning: 'Số 2', example: 'I have two cats.', exampleVn: 'Tôi có hai con mèo.', mastered: false, level: 'A1/A2', topic: 'Số đếm' },
  { word: 'Ten', phonetic: '/ten/', meaning: 'Số 10', example: 'There are ten students.', exampleVn: 'Có mười học sinh.', mastered: false, level: 'A1/A2', topic: 'Số đếm' },
  { word: 'Green', phonetic: '/ɡriːn/', meaning: 'Màu xanh lá', example: 'The grass is green.', exampleVn: 'Cỏ màu xanh lá.', mastered: false, level: 'A1/A2', topic: 'Màu sắc' },
  { word: 'Yellow', phonetic: '/ˈjel.oʊ/', meaning: 'Màu vàng', example: 'The sun is yellow.', exampleVn: 'Mặt trời màu vàng.', mastered: false, level: 'A1/A2', topic: 'Màu sắc' },
  { word: 'White', phonetic: '/waɪt/', meaning: 'Màu trắng', example: 'I like white shirts.', exampleVn: 'Tôi thích áo sơ mi trắng.', mastered: false, level: 'A1/A2', topic: 'Màu sắc' },
  { word: 'Time', phonetic: '/taɪm/', meaning: 'Thời gian', example: 'What time is it?', exampleVn: 'Bây giờ là mấy giờ?', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Week', phonetic: '/wiːk/', meaning: 'Tuần', example: 'There are seven days in a week.', exampleVn: 'Có bảy ngày trong một tuần.', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Year', phonetic: '/jɪər/', meaning: 'Năm', example: 'Happy New Year!', exampleVn: 'Chúc mừng năm mới!', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Rain', phonetic: '/reɪn/', meaning: 'Mưa', example: 'It is starting to rain.', exampleVn: 'Trời bắt đầu mưa rồi.', mastered: false, level: 'A1/A2', topic: 'Thời tiết' },
  { word: 'Cold', phonetic: '/koʊld/', meaning: 'Lạnh', example: 'I feel cold.', exampleVn: 'Tôi cảm thấy lạnh.', mastered: false, level: 'A1/A2', topic: 'Thời tiết' },
  { word: 'Hot', phonetic: '/hɒt/', meaning: 'Nóng', example: 'The weather is very hot today.', exampleVn: 'Thời tiết hôm nay rất nóng.', mastered: false, level: 'A1/A2', topic: 'Thời tiết' },
  { word: 'Apple', phonetic: '/ˈæp.əl/', meaning: 'Quả táo', example: 'An apple a day keeps the doctor away.', exampleVn: 'Mỗi ngày một quả táo giúp bạn xa lánh bác sĩ.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Bread', phonetic: '/bred/', meaning: 'Bánh mì', example: 'I eat bread for breakfast.', exampleVn: 'Tôi ăn bánh mì cho bữa sáng.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Milk', phonetic: '/mɪlk/', meaning: 'Sữa', example: 'I drink milk every morning.', exampleVn: 'Tôi uống sữa mỗi sáng.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Coffee', phonetic: '/ˈkɒf.i/', meaning: 'Cà phê', example: 'Do you want a cup of coffee?', exampleVn: 'Bạn có muốn một tách cà phê không?', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Rice', phonetic: '/raɪs/', meaning: 'Cơm, gạo', example: 'We eat rice every day.', exampleVn: 'Chúng tôi ăn cơm mỗi ngày.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Room', phonetic: '/ruːm/', meaning: 'Phòng', example: 'This is my room.', exampleVn: 'Đây là phòng của tôi.', mastered: false, level: 'A1/A2', topic: 'Nhà cửa' },
  { word: 'Bed', phonetic: '/bed/', meaning: 'Cái giường', example: 'I am going to bed.', exampleVn: 'Tôi đi ngủ đây.', mastered: false, level: 'A1/A2', topic: 'Nhà cửa' },
  { word: 'Table', phonetic: '/ˈteɪ.bəl/', meaning: 'Cái bàn', example: 'The book is on the table.', exampleVn: 'Quyển sách ở trên bàn.', mastered: false, level: 'A1/A2', topic: 'Nhà cửa' },
  { word: 'Chair', phonetic: '/tʃeər/', meaning: 'Cái ghế', example: 'Sit on the chair, please.', exampleVn: 'Mời ngồi lên ghế.', mastered: false, level: 'A1/A2', topic: 'Nhà cửa' },
  { word: 'Teacher', phonetic: '/ˈtiː.tʃər/', meaning: 'Giáo viên', example: 'My mother is a teacher.', exampleVn: 'Mẹ tôi là giáo viên.', mastered: false, level: 'A1/A2', topic: 'Công việc & Nghề nghiệp' },
  { word: 'Student', phonetic: '/ˈstjuː.dənt/', meaning: 'Học sinh', example: 'He is a good student.', exampleVn: 'Cậu ấy là một học sinh giỏi.', mastered: false, level: 'A1/A2', topic: 'Công việc & Nghề nghiệp' },
  { word: 'Car', phonetic: '/kɑːr/', meaning: 'Xe ô tô', example: 'I go to work by car.', exampleVn: 'Tôi đi làm bằng ô tô.', mastered: false, level: 'A1/A2', topic: 'Du lịch & Phương tiện giao thông' },
  { word: 'Bus', phonetic: '/bʌs/', meaning: 'Xe buýt', example: 'Let\'s take the bus.', exampleVn: 'Hãy đi xe buýt nhé.', mastered: false, level: 'A1/A2', topic: 'Du lịch & Phương tiện giao thông' },
  { word: 'Ticket', phonetic: '/ˈtɪk.ɪt/', meaning: 'Vé', example: 'I need to buy a ticket.', exampleVn: 'Tôi cần mua một cái vé.', mastered: false, level: 'A1/A2', topic: 'Du lịch & Phương tiện giao thông' },
  { word: 'Money', phonetic: '/ˈmʌn.i/', meaning: 'Tiền', example: 'I don\'t have much money.', exampleVn: 'Tôi không có nhiều tiền.', mastered: false, level: 'A1/A2', topic: 'Mua sắm' },
  { word: 'Shop', phonetic: '/ʃɒp/', meaning: 'Cửa hàng', example: 'I am going to the shop.', exampleVn: 'Tôi đang đi đến cửa hàng.', mastered: false, level: 'A1/A2', topic: 'Mua sắm' },
  { word: 'Music', phonetic: '/ˈmjuː.zɪk/', meaning: 'Âm nhạc', example: 'I love listening to music.', exampleVn: 'Tôi yêu thích nghe nhạc.', mastered: false, level: 'A1/A2', topic: 'Sở thích & Giải trí' },
  { word: 'Book', phonetic: '/bʊk/', meaning: 'Sách', example: 'I am reading a book.', exampleVn: 'Tôi đang đọc một cuốn sách.', mastered: false, level: 'A1/A2', topic: 'Sở thích & Giải trí' },
  { word: 'Game', phonetic: '/ɡeɪm/', meaning: 'Trò chơi', example: 'Let\'s play a game.', exampleVn: 'Chúng ta chơi một trò chơi nhé.', mastered: false, level: 'A1/A2', topic: 'Sở thích & Giải trí' },
  { word: 'Hand', phonetic: '/hænd/', meaning: 'Bàn tay', example: 'Wash your hands.', exampleVn: 'Hãy rửa tay của bạn.', mastered: false, level: 'A1/A2', topic: 'Sức khỏe & Cơ thể' },
  { word: 'Eye', phonetic: '/aɪ/', meaning: 'Mắt', example: 'She has blue eyes.', exampleVn: 'Cô ấy có đôi mắt xanh.', mastered: false, level: 'A1/A2', topic: 'Sức khỏe & Cơ thể' },
  { word: 'Big', phonetic: '/bɪɡ/', meaning: 'To, lớn', example: 'That is a big house.', exampleVn: 'Đó là một ngôi nhà lớn.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Small', phonetic: '/smɔːl/', meaning: 'Nhỏ', example: 'I have a small dog.', exampleVn: 'Tôi có một con chó nhỏ.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Good', phonetic: '/ɡʊd/', meaning: 'Tốt', example: 'You did a good job.', exampleVn: 'Bạn đã làm rất tốt.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Bad', phonetic: '/bæd/', meaning: 'Tệ', example: 'That was a bad idea.', exampleVn: 'Đó là một ý kiến tồi.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Happy', phonetic: '/ˈhæp.i/', meaning: 'Vui vẻ', example: 'I feel happy today.', exampleVn: 'Hôm nay tôi cảm thấy vui.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Sad', phonetic: '/sæd/', meaning: 'Buồn', example: 'Why are you sad?', exampleVn: 'Tại sao bạn buồn?', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Pen', phonetic: '/pen/', meaning: 'Bút mực', example: 'Can I borrow your pen?', exampleVn: 'Tôi có thể mượn bút của bạn không?', mastered: false, level: 'A1/A2', topic: 'Trường học' },
  { word: 'Pencil', phonetic: '/ˈpen.səl/', meaning: 'Bút chì', example: 'I need a pencil.', exampleVn: 'Tôi cần một cây bút chì.', mastered: false, level: 'A1/A2', topic: 'Trường học' },

  // =========================================================
  // BỔ SUNG ĐỢT 2 - A1/A2
  // =========================================================
  { word: 'Dog', phonetic: '/dɒɡ/', meaning: 'Con chó', example: 'I have a small dog.', exampleVn: 'Tôi có một con chó nhỏ.', mastered: false, level: 'A1/A2', topic: 'Động vật' },
  { word: 'Cat', phonetic: '/kæt/', meaning: 'Con mèo', example: 'The cat is sleeping.', exampleVn: 'Con mèo đang ngủ.', mastered: false, level: 'A1/A2', topic: 'Động vật' },
  { word: 'Bird', phonetic: '/bɜːd/', meaning: 'Con chim', example: 'A bird is singing.', exampleVn: 'Một con chim đang hót.', mastered: false, level: 'A1/A2', topic: 'Động vật' },
  { word: 'Fish', phonetic: '/fɪʃ/', meaning: 'Con cá', example: 'I like to eat fish.', exampleVn: 'Tôi thích ăn cá.', mastered: false, level: 'A1/A2', topic: 'Động vật' },
  { word: 'Shirt', phonetic: '/ʃɜːt/', meaning: 'Áo sơ mi', example: 'He wears a blue shirt.', exampleVn: 'Anh ấy mặc áo sơ mi xanh.', mastered: false, level: 'A1/A2', topic: 'Quần áo' },
  { word: 'Shoes', phonetic: '/ʃuːz/', meaning: 'Giày', example: 'I need new shoes.', exampleVn: 'Tôi cần giày mới.', mastered: false, level: 'A1/A2', topic: 'Quần áo' },
  { word: 'Dress', phonetic: '/dres/', meaning: 'Cái váy', example: 'She bought a red dress.', exampleVn: 'Cô ấy đã mua một cái váy đỏ.', mastered: false, level: 'A1/A2', topic: 'Quần áo' },
  { word: 'Chicken', phonetic: '/ˈtʃɪk.ɪn/', meaning: 'Thịt gà', example: 'We have chicken for dinner.', exampleVn: 'Chúng tôi ăn gà cho bữa tối.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Egg', phonetic: '/eɡ/', meaning: 'Quả trứng', example: 'I eat an egg for breakfast.', exampleVn: 'Tôi ăn một quả trứng cho bữa sáng.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Fruit', phonetic: '/fruːt/', meaning: 'Trái cây', example: 'Fruit is healthy.', exampleVn: 'Trái cây tốt cho sức khỏe.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'School', phonetic: '/skuːl/', meaning: 'Trường học', example: 'The children are at school.', exampleVn: 'Bọn trẻ đang ở trường.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Home', phonetic: '/hoʊm/', meaning: 'Nhà', example: 'I am going home.', exampleVn: 'Tôi đang về nhà.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Park', phonetic: '/pɑːrk/', meaning: 'Công viên', example: 'Let\'s go to the park.', exampleVn: 'Chúng ta hãy đến công viên.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Hospital', phonetic: '/ˈhɒs.pɪ.təl/', meaning: 'Bệnh viện', example: 'He is in the hospital.', exampleVn: 'Anh ấy đang ở trong bệnh viện.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Bank', phonetic: '/bæŋk/', meaning: 'Ngân hàng', example: 'I need to go to the bank.', exampleVn: 'Tôi cần đến ngân hàng.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Eat', phonetic: '/iːt/', meaning: 'Ăn', example: 'What do you want to eat?', exampleVn: 'Bạn muốn ăn gì?', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Drink', phonetic: '/drɪŋk/', meaning: 'Uống', example: 'I drink water.', exampleVn: 'Tôi uống nước.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Run', phonetic: '/rʌn/', meaning: 'Chạy', example: 'I can run fast.', exampleVn: 'Tôi có thể chạy nhanh.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Walk', phonetic: '/wɔːk/', meaning: 'Đi bộ', example: 'I walk to school.', exampleVn: 'Tôi đi bộ đến trường.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Sleep', phonetic: '/sliːp/', meaning: 'Ngủ', example: 'The baby is sleeping.', exampleVn: 'Em bé đang ngủ.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Read', phonetic: '/riːd/', meaning: 'Đọc', example: 'I like to read books.', exampleVn: 'Tôi thích đọc sách.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Write', phonetic: '/raɪt/', meaning: 'Viết', example: 'Write your name, please.', exampleVn: 'Vui lòng viết tên của bạn.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Sing', phonetic: '/sɪŋ/', meaning: 'Hát', example: 'She can sing very well.', exampleVn: 'Cô ấy hát rất hay.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Play', phonetic: '/pleɪ/', meaning: 'Chơi', example: 'Children love to play.', exampleVn: 'Trẻ con thích chơi đùa.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'New', phonetic: '/njuː/', meaning: 'Mới', example: 'I have a new car.', exampleVn: 'Tôi có một chiếc xe mới.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Old', phonetic: '/oʊld/', meaning: 'Cũ, già', example: 'My grandmother is old.', exampleVn: 'Bà tôi đã già.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Beautiful', phonetic: '/ˈbjuː.tɪ.fəl/', meaning: 'Đẹp', example: 'The flower is beautiful.', exampleVn: 'Bông hoa thật đẹp.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Ugly', phonetic: '/ˈʌɡ.li/', meaning: 'Xấu xí', example: 'That is an ugly monster.', exampleVn: 'Đó là một con quái vật xấu xí.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Fast', phonetic: '/fɑːst/', meaning: 'Nhanh', example: 'A cheetah runs fast.', exampleVn: 'Báo Gepa chạy nhanh.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Slow', phonetic: '/sloʊ/', meaning: 'Chậm', example: 'The turtle is slow.', exampleVn: 'Con rùa thì chậm.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Child', phonetic: '/tʃaɪld/', meaning: 'Đứa trẻ', example: 'He is a smart child.', exampleVn: 'Cậu bé là một đứa trẻ thông minh.', mastered: false, level: 'A1/A2', topic: 'Gia đình' },
  { word: 'Son', phonetic: '/sʌn/', meaning: 'Con trai', example: 'This is my son.', exampleVn: 'Đây là con trai tôi.', mastered: false, level: 'A1/A2', topic: 'Gia đình' },
  { word: 'Daughter', phonetic: '/ˈdɔː.tər/', meaning: 'Con gái', example: 'This is my daughter.', exampleVn: 'Đây là con gái tôi.', mastered: false, level: 'A1/A2', topic: 'Gia đình' },
  { word: 'Today', phonetic: '/təˈdeɪ/', meaning: 'Hôm nay', example: 'What are you doing today?', exampleVn: 'Hôm nay bạn làm gì?', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Yesterday', phonetic: '/ˈjes.tə.deɪ/', meaning: 'Hôm qua', example: 'I was busy yesterday.', exampleVn: 'Hôm qua tôi bận.', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Tomorrow', phonetic: '/təˈmɒr.oʊ/', meaning: 'Ngày mai', example: 'See you tomorrow.', exampleVn: 'Hẹn gặp bạn ngày mai.', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Morning', phonetic: '/ˈmɔː.nɪŋ/', meaning: 'Buổi sáng', example: 'Good morning!', exampleVn: 'Chào buổi sáng!', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Evening', phonetic: '/ˈiːv.nɪŋ/', meaning: 'Buổi tối', example: 'Good evening!', exampleVn: 'Chào buổi tối!', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Night', phonetic: '/naɪt/', meaning: 'Ban đêm', example: 'Good night!', exampleVn: 'Chúc ngủ ngon!', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Three', phonetic: '/θriː/', meaning: 'Số 3', example: 'She has three dogs.', exampleVn: 'Cô ấy có ba con chó.', mastered: false, level: 'A1/A2', topic: 'Số đếm' },
  { word: 'Four', phonetic: '/fɔːr/', meaning: 'Số 4', example: 'There are four seasons.', exampleVn: 'Có bốn mùa.', mastered: false, level: 'A1/A2', topic: 'Số đếm' },
  { word: 'Five', phonetic: '/faɪv/', meaning: 'Số 5', example: 'Give me five.', exampleVn: 'Đập tay nào.', mastered: false, level: 'A1/A2', topic: 'Số đếm' },
  { word: 'Bike', phonetic: '/baɪk/', meaning: 'Xe đạp', example: 'I ride my bike to school.', exampleVn: 'Tôi đạp xe đến trường.', mastered: false, level: 'A1/A2', topic: 'Du lịch & Phương tiện giao thông' },
  { word: 'Plane', phonetic: '/pleɪn/', meaning: 'Máy bay', example: 'The plane is flying.', exampleVn: 'Máy bay đang bay.', mastered: false, level: 'A1/A2', topic: 'Du lịch & Phương tiện giao thông' },
  { word: 'Goodbye', phonetic: '/ɡʊdˈbaɪ/', meaning: 'Tạm biệt', example: 'Goodbye, see you later.', exampleVn: 'Tạm biệt, hẹn gặp lại.', mastered: false, level: 'A1/A2', topic: 'Chào hỏi' },
  { word: 'Thank you', phonetic: '/θæŋk juː/', meaning: 'Cảm ơn bạn', example: 'Thank you for your help.', exampleVn: 'Cảm ơn sự giúp đỡ của bạn.', mastered: false, level: 'A1/A2', topic: 'Chào hỏi' },
  { word: 'Yes', phonetic: '/jes/', meaning: 'Đúng, vâng', example: 'Yes, I am a student.', exampleVn: 'Vâng, tôi là học sinh.', mastered: false, level: 'A1/A2', topic: 'Chào hỏi' },
  { word: 'No', phonetic: '/noʊ/', meaning: 'Không', example: 'No, I don\'t like it.', exampleVn: 'Không, tôi không thích nó.', mastered: false, level: 'A1/A2', topic: 'Chào hỏi' },
  { word: 'Please', phonetic: '/pliːz/', meaning: 'Làm ơn', example: 'Please help me.', exampleVn: 'Làm ơn giúp tôi.', mastered: false, level: 'A1/A2', topic: 'Chào hỏi' },
  { word: 'Sorry', phonetic: '/ˈsɒr.i/', meaning: 'Xin lỗi', example: 'I am sorry.', exampleVn: 'Tôi xin lỗi.', mastered: false, level: 'A1/A2', topic: 'Chào hỏi' },
  { word: 'Black', phonetic: '/blæk/', meaning: 'Màu đen', example: 'I have a black cat.', exampleVn: 'Tôi có một con mèo đen.', mastered: false, level: 'A1/A2', topic: 'Màu sắc' },
  { word: 'Orange', phonetic: '/ˈɒr.ɪndʒ/', meaning: 'Màu cam', example: 'The orange is orange.', exampleVn: 'Quả cam có màu cam.', mastered: false, level: 'A1/A2', topic: 'Màu sắc' },
  { word: 'Purple', phonetic: '/ˈpɜː.pəl/', meaning: 'Màu tím', example: 'Grapes are purple.', exampleVn: 'Nho có màu tím.', mastered: false, level: 'A1/A2', topic: 'Màu sắc' },
  { word: 'Brown', phonetic: '/braʊn/', meaning: 'Màu nâu', example: 'The dog is brown.', exampleVn: 'Con chó màu nâu.', mastered: false, level: 'A1/A2', topic: 'Màu sắc' },
  { word: 'Baby', phonetic: '/ˈbeɪ.bi/', meaning: 'Em bé', example: 'The baby is crying.', exampleVn: 'Em bé đang khóc.', mastered: false, level: 'A1/A2', topic: 'Gia đình' },
  { word: 'Man', phonetic: '/mæn/', meaning: 'Đàn ông', example: 'He is a tall man.', exampleVn: 'Anh ấy là một người đàn ông cao.', mastered: false, level: 'A1/A2', topic: 'Giới thiệu bản thân' },
  { word: 'Woman', phonetic: '/ˈwʊm.ən/', meaning: 'Phụ nữ', example: 'She is a smart woman.', exampleVn: 'Bà ấy là một người phụ nữ thông minh.', mastered: false, level: 'A1/A2', topic: 'Giới thiệu bản thân' },
  { word: 'Boy', phonetic: '/bɔɪ/', meaning: 'Cậu bé', example: 'The boy is playing.', exampleVn: 'Cậu bé đang chơi.', mastered: false, level: 'A1/A2', topic: 'Giới thiệu bản thân' },
  { word: 'Girl', phonetic: '/ɡɜːl/', meaning: 'Cô bé', example: 'The girl is reading.', exampleVn: 'Cô bé đang đọc sách.', mastered: false, level: 'A1/A2', topic: 'Giới thiệu bản thân' },
  { word: 'Love', phonetic: '/lʌv/', meaning: 'Yêu', example: 'I love my family.', exampleVn: 'Tôi yêu gia đình tôi.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Like', phonetic: '/laɪk/', meaning: 'Thích', example: 'I like apples.', exampleVn: 'Tôi thích táo.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Have', phonetic: '/hæv/', meaning: 'Có', example: 'I have a pen.', exampleVn: 'Tôi có một cái bút.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Go', phonetic: '/ɡoʊ/', meaning: 'Đi', example: 'I go to school.', exampleVn: 'Tôi đi học.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'See', phonetic: '/siː/', meaning: 'Nhìn thấy', example: 'I see a bird.', exampleVn: 'Tôi thấy một con chim.', mastered: false, level: 'A1/A2', topic: 'Động từ' },

  // =========================================================
  // B1/B2 (Trung cấp)
  // =========================================================
  { word: 'Ubiquitous', phonetic: '/juːˈbɪk.wɪ.təs/', meaning: 'Có mặt ở khắp mọi nơi', example: 'Smartphones have become ubiquitous in modern society.', exampleVn: 'Điện thoại thông minh đã trở nên phổ biến ở khắp mọi nơi trong xã hội hiện đại.', mastered: false, level: 'B1/B2', topic: 'Công nghệ' },
  { word: 'Ephemeral', phonetic: '/ɪˈfem.ər.əl/', meaning: 'Phù du, chóng tàn', example: 'Fame in the modern era is often ephemeral.', exampleVn: 'Danh vọng trong thời đại hiện đại thường chỉ là phù du.', mastered: false, level: 'B1/B2', topic: 'Triết lý' },
  { word: 'Negotiate', phonetic: '/nəˈɡoʊ.ʃi.eɪt/', meaning: 'Đàm phán', example: 'We need to negotiate a better price.', exampleVn: 'Chúng ta cần đàm phán một mức giá tốt hơn.', mastered: true, level: 'B1/B2', topic: 'Kinh doanh' },

  // =========================================================
  // C1/C2 (Nâng cao)
  // =========================================================
  { word: 'Eloquent', phonetic: '/ˈel.ə.kwənt/', meaning: 'Hùng hồn, có khả năng diễn đạt lưu loát', example: 'She delivered an eloquent speech about climate change.', exampleVn: 'Cô ấy đã có một bài phát biểu hùng hồn về biến đổi khí hậu.', mastered: false, level: 'C1/C2', topic: 'Xã hội' },
  { word: 'Meticulous', phonetic: '/məˈtɪk.jə.ləs/', meaning: 'Tỉ mỉ, cẩn thận', example: 'The scientist was meticulous in recording her data.', exampleVn: 'Nhà khoa học đã rất tỉ mỉ trong việc ghi lại dữ liệu của cô ấy.', mastered: false, level: 'C1/C2', topic: 'Nghiên cứu' },
  { word: 'Pragmatic', phonetic: '/præɡˈmæt.ɪk/', meaning: 'Thực dụng, thực tế', example: 'A pragmatic approach to the problem is needed.', exampleVn: 'Cần một cách tiếp cận thực tế đối với vấn đề.', mastered: false, level: 'C1/C2', topic: 'Kinh doanh' },

  // =========================================================
  // BỔ SUNG 100+ TỪ A1/A2 MỚI
  // =========================================================

  // Topic: Động từ (Verbs)
  { word: 'Help', phonetic: '/help/', meaning: 'Giúp đỡ', example: 'Can you help me?', exampleVn: 'Bạn có thể giúp tôi không?', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Listen', phonetic: '/ˈlɪs.ən/', meaning: 'Nghe', example: 'Listen to the music.', exampleVn: 'Hãy nghe nhạc.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Talk', phonetic: '/tɔːk/', meaning: 'Nói chuyện', example: 'We need to talk.', exampleVn: 'Chúng ta cần nói chuyện.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Look', phonetic: '/lʊk/', meaning: 'Nhìn', example: 'Look at the picture.', exampleVn: 'Hãy nhìn vào bức tranh.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Find', phonetic: '/faɪnd/', meaning: 'Tìm thấy', example: 'I can\'t find my keys.', exampleVn: 'Tôi không thể tìm thấy chìa khóa.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Give', phonetic: '/ɡɪv/', meaning: 'Đưa', example: 'Give me the book.', exampleVn: 'Đưa tôi quyển sách.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Take', phonetic: '/teɪk/', meaning: 'Lấy, Mang', example: 'Take an umbrella.', exampleVn: 'Hãy mang theo một cây dù.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Want', phonetic: '/wɒnt/', meaning: 'Muốn', example: 'I want some water.', exampleVn: 'Tôi muốn một ít nước.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Need', phonetic: '/niːd/', meaning: 'Cần', example: 'I need help.', exampleVn: 'Tôi cần sự giúp đỡ.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Know', phonetic: '/noʊ/', meaning: 'Biết', example: 'I know the answer.', exampleVn: 'Tôi biết câu trả lời.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Think', phonetic: '/θɪŋk/', meaning: 'Nghĩ', example: 'What do you think?', exampleVn: 'Bạn nghĩ gì?', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Come', phonetic: '/kʌm/', meaning: 'Đến', example: 'Are you coming to the party?', exampleVn: 'Bạn có đến bữa tiệc không?', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Work', phonetic: '/wɜːrk/', meaning: 'Làm việc', example: 'I work in an office.', exampleVn: 'Tôi làm việc ở văn phòng.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Live', phonetic: '/lɪv/', meaning: 'Sống', example: 'Where do you live?', exampleVn: 'Bạn sống ở đâu?', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Open', phonetic: '/ˈoʊ.pən/', meaning: 'Mở', example: 'Open the door.', exampleVn: 'Mở cửa ra.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Close', phonetic: '/kloʊz/', meaning: 'Đóng', example: 'Close the window.', exampleVn: 'Đóng cửa sổ lại.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Stop', phonetic: '/stɒp/', meaning: 'Dừng lại', example: 'Stop the car.', exampleVn: 'Dừng xe lại.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Start', phonetic: '/stɑːrt/', meaning: 'Bắt đầu', example: 'The class starts at 9.', exampleVn: 'Lớp học bắt đầu lúc 9 giờ.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Wait', phonetic: '/weɪt/', meaning: 'Đợi', example: 'Wait for me.', exampleVn: 'Đợi tôi với.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Buy', phonetic: '/baɪ/', meaning: 'Mua', example: 'I need to buy food.', exampleVn: 'Tôi cần mua thức ăn.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Sell', phonetic: '/sel/', meaning: 'Bán', example: 'They sell flowers.', exampleVn: 'Họ bán hoa.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Pay', phonetic: '/peɪ/', meaning: 'Trả tiền', example: 'I need to pay the bill.', exampleVn: 'Tôi cần thanh toán hóa đơn.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Ask', phonetic: '/æsk/', meaning: 'Hỏi', example: 'Ask a question.', exampleVn: 'Hãy hỏi một câu hỏi.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Answer', phonetic: '/ˈæn.sər/', meaning: 'Trả lời', example: 'Answer the phone.', exampleVn: 'Trả lời điện thoại đi.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Call', phonetic: '/kɔːl/', meaning: 'Gọi điện', example: 'I will call you later.', exampleVn: 'Tôi sẽ gọi bạn sau.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Try', phonetic: '/traɪ/', meaning: 'Thử', example: 'Try this cake.', exampleVn: 'Hãy thử cái bánh này.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Feel', phonetic: '/fiːl/', meaning: 'Cảm thấy', example: 'How do you feel?', exampleVn: 'Bạn cảm thấy thế nào?', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Learn', phonetic: '/lɜːrn/', meaning: 'Học', example: 'I want to learn English.', exampleVn: 'Tôi muốn học tiếng Anh.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Teach', phonetic: '/tiːtʃ/', meaning: 'Dạy', example: 'She teaches math.', exampleVn: 'Cô ấy dạy toán.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Sit', phonetic: '/sɪt/', meaning: 'Ngồi', example: 'Sit down, please.', exampleVn: 'Mời ngồi.', mastered: false, level: 'A1/A2', topic: 'Động từ' },
  { word: 'Stand', phonetic: '/stænd/', meaning: 'Đứng', example: 'Stand up.', exampleVn: 'Đứng dậy.', mastered: false, level: 'A1/A2', topic: 'Động từ' },

  // Topic: Địa điểm (Places)
  { word: 'Supermarket', phonetic: '/ˈsuː.pə.mɑː.kɪt/', meaning: 'Siêu thị', example: 'I am at the supermarket.', exampleVn: 'Tôi đang ở siêu thị.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Restaurant', phonetic: '/ˈres.trɒnt/', meaning: 'Nhà hàng', example: 'Let\'s eat at a restaurant.', exampleVn: 'Hãy ăn ở nhà hàng nhé.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Cafe', phonetic: '/ˈkæf.eɪ/', meaning: 'Quán cà phê', example: 'I am at the cafe.', exampleVn: 'Tôi đang ở quán cà phê.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Library', phonetic: '/ˈlaɪ.brər.i/', meaning: 'Thư viện', example: 'I study in the library.', exampleVn: 'Tôi học ở thư viện.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Beach', phonetic: '/biːtʃ/', meaning: 'Bãi biển', example: 'I like the beach.', exampleVn: 'Tôi thích bãi biển.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Mountain', phonetic: '/ˈmaʊn.tən/', meaning: 'Núi', example: 'The mountain is high.', exampleVn: 'Ngọn núi thật cao.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'City', phonetic: '/ˈsɪt.i/', meaning: 'Thành phố', example: 'Hanoi is a big city.', exampleVn: 'Hà Nội là một thành phố lớn.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Country', phonetic: '/ˈkʌn.tri/', meaning: 'Đất nước', example: 'Vietnam is my country.', exampleVn: 'Việt Nam là đất nước tôi.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Street', phonetic: '/striːt/', meaning: 'Đường phố', example: 'This is my street.', exampleVn: 'Đây là đường phố của tôi.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Office', phonetic: '/ˈɒf.ɪs/', meaning: 'Văn phòng', example: 'My dad works in an office.', exampleVn: 'Bố tôi làm việc ở văn phòng.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Cinema', phonetic: '/ˈsɪn.ə.mə/', meaning: 'Rạp chiếu phim', example: 'Let\'s go to the cinema.', exampleVn: 'Hãy đi xem phim nhé.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Station', phonetic: '/ˈsteɪ.ʃən/', meaning: 'Nhà ga', example: 'The train station is busy.', exampleVn: 'Nhà ga tàu hỏa rất bận rộn.', mastered: false, level: 'A1/A2', topic: 'Địa điểm' },
  { word: 'Bathroom', phonetic: '/ˈbɑːθ.ruːm/', meaning: 'Phòng tắm', example: 'Where is the bathroom?', exampleVn: 'Phòng tắm ở đâu?', mastered: false, level: 'A1/A2', topic: 'Nhà cửa' },
  { word: 'Bedroom', phonetic: '/ˈbed.ruːm/', meaning: 'Phòng ngủ', example: 'My bedroom is small.', exampleVn: 'Phòng ngủ của tôi nhỏ.', mastered: false, level: 'A1/A2', topic: 'Nhà cửa' },

  // Topic: Mô tả người & vật (Adjectives)
  { word: 'Easy', phonetic: '/ˈiː.zi/', meaning: 'Dễ', example: 'The test was easy.', exampleVn: 'Bài kiểm tra rất dễ.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Difficult', phonetic: '/ˈdɪf.ɪ.kəlt/', meaning: 'Khó', example: 'English is not difficult.', exampleVn: 'Tiếng Anh không khó.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Cheap', phonetic: '/tʃiːp/', meaning: 'Rẻ', example: 'This hat is cheap.', exampleVn: 'Cái mũ này rẻ.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Expensive', phonetic: '/ɪkˈspen.sɪv/', meaning: 'Đắt', example: 'The car is expensive.', exampleVn: 'Chiếc xe ô tô đó đắt tiền.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Clean', phonetic: '/kliːn/', meaning: 'Sạch', example: 'Your room is clean.', exampleVn: 'Phòng của bạn sạch sẽ.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Dirty', phonetic: '/ˈdɜː.ti/', meaning: 'Bẩn', example: 'My shoes are dirty.', exampleVn: 'Giày của tôi bị bẩn.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Right', phonetic: '/raɪt/', meaning: 'Đúng', example: 'That is the right answer.', exampleVn: 'Đó là câu trả lời đúng.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Wrong', phonetic: '/rɒŋ/', meaning: 'Sai', example: 'That is the wrong number.', exampleVn: 'Đó là số sai.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Strong', phonetic: '/strɒŋ/', meaning: 'Khỏe', example: 'He is very strong.', exampleVn: 'Anh ấy rất khỏe.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Weak', phonetic: '/wiːk/', meaning: 'Yếu', example: 'I feel weak today.', exampleVn: 'Hôm nay tôi cảm thấy yếu.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Hungry', phonetic: '/ˈhʌŋ.ɡri/', meaning: 'Đói', example: 'I am hungry.', exampleVn: 'Tôi đói bụng.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Thirsty', phonetic: '/ˈθɜː.sti/', meaning: 'Khát', example: 'I am thirsty.', exampleVn: 'Tôi khát nước.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Tired', phonetic: '/taɪəd/', meaning: 'Mệt', example: 'I am very tired.', exampleVn: 'Tôi rất mệt.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Bored', phonetic: '/bɔːd/', meaning: 'Chán', example: 'I am bored.', exampleVn: 'Tôi đang chán.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Interesting', phonetic: '/ˈɪn.trəs.tɪŋ/', meaning: 'Thú vị', example: 'The book is interesting.', exampleVn: 'Quyển sách thật thú vị.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Empty', phonetic: '/ˈemp.ti/', meaning: 'Trống rỗng', example: 'The box is empty.', exampleVn: 'Cái hộp trống rỗng.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Full', phonetic: '/fʊl/', meaning: 'Đầy', example: 'The glass is full.', exampleVn: 'Cái ly đã đầy.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Loud', phonetic: '/laʊd/', meaning: 'Ồn ào', example: 'The music is too loud.', exampleVn: 'Nhạc quá ồn ào.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Quiet', phonetic: '/ˈkwaɪ.ət/', meaning: 'Yên tĩnh', example: 'Please be quiet.', exampleVn: 'Làm ơn hãy yên tĩnh.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Young', phonetic: '/jʌŋ/', meaning: 'Trẻ', example: 'She is very young.', exampleVn: 'Cô ấy rất trẻ.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },
  { word: 'Kind', phonetic: '/kaɪnd/', meaning: 'Tốt bụng', example: 'He is a kind man.', exampleVn: 'Anh ấy là một người đàn ông tốt bụng.', mastered: false, level: 'A1/A2', topic: 'Mô tả người & vật' },

  // Topic: Đồ ăn & Đồ uống (Food & Drink)
  { word: 'Vegetable', phonetic: '/ˈvedʒ.tə.bəl/', meaning: 'Rau', example: 'Eat your vegetables.', exampleVn: 'Ăn rau của bạn đi.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Meat', phonetic: '/miːt/', meaning: 'Thịt', example: 'I don\'t eat meat.', exampleVn: 'Tôi không ăn thịt.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Cheese', phonetic: '/tʃiːz/', meaning: 'Phô mai', example: 'I like cheese.', exampleVn: 'Tôi thích phô mai.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Juice', phonetic: '/dʒuːs/', meaning: 'Nước ép', example: 'I want orange juice.', exampleVn: 'Tôi muốn nước cam ép.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Tea', phonetic: '/tiː/', meaning: 'Trà', example: 'Do you want tea or coffee?', exampleVn: 'Bạn muốn trà hay cà phê?', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Sugar', phonetic: '/ˈʃʊɡ.ər/', meaning: 'Đường', example: 'I need sugar for my coffee.', exampleVn: 'Tôi cần đường cho cà phê.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Salt', phonetic: '/sɒlt/', meaning: 'Muối', example: 'Add some salt.', exampleVn: 'Thêm một chút muối.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Breakfast', phonetic: '/ˈbrek.fəst/', meaning: 'Bữa sáng', example: 'What\'s for breakfast?', exampleVn: 'Bữa sáng có gì?', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Lunch', phonetic: '/lʌntʃ/', meaning: 'Bữa trưa', example: 'It\'s time for lunch.', exampleVn: 'Đến giờ ăn trưa rồi.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Dinner', phonetic: '/ˈdɪn.ər/', meaning: 'Bữa tối', example: 'I am cooking dinner.', exampleVn: 'Tôi đang nấu bữa tối.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Cake', phonetic: '/keɪk/', meaning: 'Bánh ngọt', example: 'I want a piece of cake.', exampleVn: 'Tôi muốn một miếng bánh ngọt.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },
  { word: 'Chocolate', phonetic: '/ˈtʃɒk.lət/', meaning: 'Sô cô la', example: 'I love chocolate.', exampleVn: 'Tôi yêu sô cô la.', mastered: false, level: 'A1/A2', topic: 'Đồ ăn & Đồ uống' },

  // Topic: Gia đình (Family) & Giới thiệu bản thân
  { word: 'Friend', phonetic: '/frend/', meaning: 'Bạn bè', example: 'He is my best friend.', exampleVn: 'Anh ấy là bạn thân nhất của tôi.', mastered: false, level: 'A1/A2', topic: 'Giới thiệu bản thân' },
  { word: 'People', phonetic: '/ˈpiː.pəl/', meaning: 'Mọi người', example: 'There are many people here.', exampleVn: 'Có rất nhiều người ở đây.', mastered: false, level: 'A1/A2', topic: 'Giới thiệu bản thân' },
  { word: 'Grandmother', phonetic: '/ˈɡræn.mʌð.ər/', meaning: 'Bà', example: 'My grandmother is 80.', exampleVn: 'Bà tôi 80 tuổi.', mastered: false, level: 'A1/A2', topic: 'Gia đình' },
  { word: 'Grandfather', phonetic: '/ˈɡræn.fɑː.ðər/', meaning: 'Ông', example: 'My grandfather likes to read.', exampleVn: 'Ông tôi thích đọc sách.', mastered: false, level: 'A1/A2', topic: 'Gia đình' },
  { word: 'Parents', phonetic: '/ˈpeə.rənts/', meaning: 'Cha mẹ', example: 'My parents are doctors.', exampleVn: 'Cha mẹ tôi là bác sĩ.', mastered: false, level: 'A1/A2', topic: 'Gia đình' },
  { word: 'Husband', phonetic: '/ˈhʌz.bənd/', meaning: 'Chồng', example: 'This is my husband.', exampleVn: 'Đây là chồng tôi.', mastered: false, level: 'A1/A2', topic: 'Gia đình' },
  { word: 'Wife', phonetic: '/waɪf/', meaning: 'Vợ', example: 'This is my wife.', exampleVn: 'Đây là vợ tôi.', mastered: false, level: 'A1/A2', topic: 'Gia đình' },

  // Topic: Quần áo (Clothes)
  { word: 'Hat', phonetic: '/hæt/', meaning: 'Mũ', example: 'I like your hat.', exampleVn: 'Tôi thích cái mũ của bạn.', mastered: false, level: 'A1/A2', topic: 'Quần áo' },
  { word: 'Jacket', phonetic: '/ˈdʒæk.ɪt/', meaning: 'Áo khoác', example: 'It is cold, wear a jacket.', exampleVn: 'Trời lạnh, hãy mặc áo khoác.', mastered: false, level: 'A1/A2', topic: 'Quần áo' },
  { word: 'Socks', phonetic: '/sɒks/', meaning: 'Tất', example: 'I need new socks.', exampleVn: 'Tôi cần tất mới.', mastered: false, level: 'A1/A2', topic: 'Quần áo' },
  { word: 'Trousers', phonetic: '/ˈtraʊ.zəz/', meaning: 'Quần dài', example: 'He wears black trousers.', exampleVn: 'Anh ấy mặc quần dài đen.', mastered: false, level: 'A1/A2', topic: 'Quần áo' },
  { word: 'Skirt', phonetic: '/skɜːrt/', meaning: 'Chân váy', example: 'She wears a blue skirt.', exampleVn: 'Cô ấy mặc chân váy xanh.', mastered: false, level: 'A1/A2', topic: 'Quần áo' },

  // Topic: Thời tiết (Weather)
  { word: 'Cloudy', phonetic: '/ˈklaʊ.di/', meaning: 'Nhiều mây', example: 'It is cloudy today.', exampleVn: 'Hôm nay trời nhiều mây.', mastered: false, level: 'A1/A2', topic: 'Thời tiết' },
  { word: 'Windy', phonetic: '/ˈwɪn.di/', meaning: 'Nhiều gió', example: 'It is very windy.', exampleVn: 'Trời rất nhiều gió.', mastered: false, level: 'A1/A2', topic: 'Thời tiết' },
  { word: 'Snow', phonetic: '/snoʊ/', meaning: 'Tuyết', example: 'Look at the snow!', exampleVn: 'Nhìn tuyết kìa!', mastered: false, level: 'A1/A2', topic: 'Thời tiết' },

  // Topic: Sức khỏe & Cơ thể (Health & Body)
  { word: 'Face', phonetic: '/feɪs/', meaning: 'Khuôn mặt', example: 'Wash your face.', exampleVn: 'Hãy rửa mặt.', mastered: false, level: 'A1/A2', topic: 'Sức khỏe & Cơ thể' },
  { word: 'Nose', phonetic: '/noʊz/', meaning: 'Mũi', example: 'This is my nose.', exampleVn: 'Đây là mũi của tôi.', mastered: false, level: 'A1/A2', topic: 'Sức khỏe & Cơ thể' },
  { word: 'Mouth', phonetic: '/maʊθ/', meaning: 'Miệng', example: 'Open your mouth.', exampleVn: 'Mở miệng ra.', mastered: false, level: 'A1/A2', topic: 'Sức khỏe & Cơ thể' },
  { word: 'Arm', phonetic: '/ɑːrm/', meaning: 'Cánh tay', example: 'My arm hurts.', exampleVn: 'Cánh tay tôi bị đau.', mastered: false, level: 'A1/A2', topic: 'Sức khỏe & Cơ thể' },
  { word: 'Leg', phonetic: '/leɡ/', meaning: 'Chân', example: 'I broke my leg.', exampleVn: 'Tôi bị gãy chân.', mastered: false, level: 'A1/A2', topic: 'Sức khỏe & Cơ thể' },
  { word: 'Foot', phonetic: '/fʊt/', meaning: 'Bàn chân', example: 'My foot is cold.', exampleVn: 'Bàn chân tôi bị lạnh.', mastered: false, level: 'A1/A2', topic: 'Sức khỏe & Cơ thể' },
  { word: 'Feet', phonetic: '/fiːt/', meaning: 'Nhiều bàn chân', example: 'Wash your feet.', exampleVn: 'Hãy rửa chân của bạn.', mastered: false, level: 'A1/A2', topic: 'Sức khỏe & Cơ thể' },

  // Topic: Số đếm (Numbers)
  { word: 'Six', phonetic: '/sɪks/', meaning: 'Số 6', example: 'I have six books.', exampleVn: 'Tôi có sáu quyển sách.', mastered: false, level: 'A1/A2', topic: 'Số đếm' },
  { word: 'Seven', phonetic: '/ˈsev.ən/', meaning: 'Số 7', example: 'There are seven days in a week.', exampleVn: 'Có bảy ngày trong tuần.', mastered: false, level: 'A1/A2', topic: 'Số đếm' },
  { word: 'Eight', phonetic: '/eɪt/', meaning: 'Số 8', example: 'I have eight pencils.', exampleVn: 'Tôi có tám cây bút chì.', mastered: false, level: 'A1/A2', topic: 'Số đếm' },
  { word: 'Nine', phonetic: '/naɪn/', meaning: 'Số 9', example: 'She is nine years old.', exampleVn: 'Cô bé 9 tuổi.', mastered: false, level: 'A1/A2', topic: 'Số đếm' },
  { word: 'Twenty', phonetic: '/ˈtwen.ti/', meaning: 'Số 20', example: 'I have twenty dollars.', exampleVn: 'Tôi có 20 đô la.', mastered: false, level: 'A1/A2', topic: 'Số đếm' },
  { word: 'Fifty', phonetic: '/ˈfɪf.ti/', meaning: 'Số 50', example: 'There are 50 states in the USA.', exampleVn: 'Có 50 tiểu bang ở Mỹ.', mastered: false, level: 'A1/A2', topic: 'Số đếm' },
  { word: 'Hundred', phonetic: '/ˈhʌn.drəd/', meaning: 'Một trăm', example: 'One hundred people.', exampleVn: 'Một trăm người.', mastered: false, level: 'A1/A2', topic: 'Số đếm' },

  // Topic: Thời gian (Time)
  { word: 'Minute', phonetic: '/ˈmɪn.ɪt/', meaning: 'Phút', example: 'Wait a minute.', exampleVn: 'Đợi một phút.', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Hour', phonetic: '/aʊər/', meaning: 'Giờ', example: 'It takes one hour.', exampleVn: 'Mất một giờ đồng hồ.', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Second', phonetic: '/ˈsek.ənd/', meaning: 'Giây', example: 'Wait a second.', exampleVn: 'Đợi một giây.', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'O\'clock', phonetic: '/əˈklɒk/', meaning: 'Giờ đúng', example: 'It is 5 o\'clock.', exampleVn: 'Bây giờ là 5 giờ đúng.', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Always', phonetic: '/ˈɔːl.weɪz/', meaning: 'Luôn luôn', example: 'I always wake up early.', exampleVn: 'Tôi luôn luôn thức dậy sớm.', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Sometimes', phonetic: '/ˈsʌm.taɪmz/', meaning: 'Thỉnh thoảng', example: 'I sometimes drink coffee.', exampleVn: 'Tôi thỉnh thoảng uống cà phê.', mastered: false, level: 'A1/A2', topic: 'Thời gian' },
  { word: 'Never', phonetic: '/ˈnev.ər/', meaning: 'Không bao giờ', example: 'I never eat meat.', exampleVn: 'Tôi không bao giờ ăn thịt.', mastered: false, level: 'A1/A2', topic: 'Thời gian' },

  // Topic: Động vật (Animals)
  { word: 'Horse', phonetic: '/hɔːs/', meaning: 'Con ngựa', example: 'I can ride a horse.', exampleVn: 'Tôi có thể cưỡi ngựa.', mastered: false, level: 'A1/A2', topic: 'Động vật' },
  { word: 'Cow', phonetic: '/kaʊ/', meaning: 'Con bò', example: 'The cow eats grass.', exampleVn: 'Con bò ăn cỏ.', mastered: false, level: 'A1/A2', topic: 'Động vật' },
  { word: 'Pig', phonetic: '/pɪɡ/', meaning: 'Con lợn', example: 'A pig is pink.', exampleVn: 'Con lợn màu hồng.', mastered: false, level: 'A1/A2', topic: 'Động vật' },
  { word: 'Sheep', phonetic: '/ʃiːp/', meaning: 'Con cừu', example: 'I see a sheep.', exampleVn: 'Tôi thấy một con cừu.', mastered: false, level: 'A1/A2', topic: 'Động vật' },
  // { word: 'Chicken', phonetic: '/ˈtʃɪk.ɪn/', meaning: 'Con gà', example: 'The chicken has eggs.', exampleVn: 'Con gà có trứng.', mastered: false, level: 'A1/A2', topic: 'Động vật' }, // Note: Also exists as food
  { word: 'Duck', phonetic: '/dʌk/', meaning: 'Con vịt', example: 'The duck is swimming.', exampleVn: 'Con vịt đang bơi.', mastered: false, level: 'A1/A2', topic: 'Động vật' },
  { word: 'Bear', phonetic: '/beər/', meaning: 'Con gấu', example: 'The bear is big.', exampleVn: 'Con gấu thật to.', mastered: false, level: 'A1/A2', topic: 'Động vật' },
  { word: 'Lion', phonetic: '/ˈlaɪ.ən/', meaning: 'Con sư tử', example: 'The lion is the king.', exampleVn: 'Sư tử là vua.', mastered: false, level: 'A1/A2', topic: 'Động vật' },
  { word: 'Tiger', phonetic: '/ˈtaɪ.ɡər/', meaning: 'Con hổ', example: 'The tiger is fast.', exampleVn: 'Con hổ rất nhanh.', mastered: false, level: 'A1/A2', topic: 'Động vật' },
  { word: 'Elephant', phonetic: '/ˈel.ɪ.fənt/', meaning: 'Con voi', example: 'The elephant is big.', exampleVn: 'Con voi rất to.', mastered: false, level: 'A1/A2', topic: 'Động vật' },
  { word: 'Monkey', phonetic: '/ˈmʌŋ.ki/', meaning: 'Con khỉ', example: 'The monkey eats bananas.', exampleVn: 'Con khỉ ăn chuối.', mastered: false, level: 'A1/A2', topic: 'Động vật' },

];

// Định nghĩa các chủ đề theo cấp độ cho mục đích lọc (Giữ nguyên)
const TOPICS_BY_LEVEL = {
    'A1/A2': [
        'Tất cả (A1/A2)',
        'Chào hỏi', 'Giới thiệu bản thân', 'Gia đình', 'Số đếm', 
        'Màu sắc', 'Thời gian', 'Thời tiết', 'Đồ ăn & Đồ uống', 'Nhà cửa',
'Sở thích & Giải trí', 'Sức khỏe & Cơ thể', 'Mô tả người & vật', 'Trường học',
        'Động vật', 'Quần áo', 'Địa điểm', 'Động từ' // Thêm các chủ đề mới vào danh sách
    ],
    'B1/B2': ['Tất cả (B1/B2)', 'Công nghệ', 'Triết lý', 'Kinh doanh'],
    'C1/C2': ['Tất cả (C1/C2)', 'Xã hội', 'Nghiên cứu', 'Kinh doanh'],
};


// ************************************************************
// TTS UTILITY FUNCTIONS (Giữ nguyên)
// ************************************************************

const base64ToArrayBuffer = (base64) => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
};

const pcmToWav = (pcm16, sampleRate = 24000) => {
  const dataView = new DataView(new ArrayBuffer(44));
  
  const writeString = (offset, str) => {
      for (let i = 0; i < str.length; i++) dataView.setUint8(offset + i, str.charCodeAt(i));
  };

  writeString(0, 'RIFF');
  dataView.setUint32(4, 36 + pcm16.length * 2, true); 
  writeString(8, 'WAVE');

  writeString(12, 'fmt ');
  dataView.setUint32(16, 16, true);
  dataView.setUint16(20, 1, true); 
  dataView.setUint16(22, 1, true); 
  dataView.setUint32(24, sampleRate, true);
  dataView.setUint32(28, sampleRate * 2, true); 
  dataView.setUint16(32, 2, true); 
  dataView.setUint16(34, 16, true); 

  writeString(36, 'data');
  dataView.setUint32(40, pcm16.length * 2, true);

  const output = new Uint8Array(44 + pcm16.length * 2);
  output.set(new Uint8Array(dataView.buffer), 0);
  output.set(new Uint8Array(pcm16.buffer), 44);

  return new Blob([output.buffer], { type: 'audio/wav' });
};


// Component Flashcard 
const Flashcard = ({ 
    word, phonetic, meaning, example, exampleVn, 
    onReveal, handleMastered, 
    cachedAudioUrl, handleSpeakFallback, topic, level, 
    isFirst, isLast, 
    // Đã loại bỏ handleNext, handlePrev
    handleNext, handlePrev // Vẫn giữ để cho logic swipe/mark có thể sử dụng (nhưng sẽ không gọi từ nút bấm)
}) => {
  const [isRevealed, setIsRevealed] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false); 
  
  // State và Ref cho Swipe
  const cardRef = useRef(null);
  const startXRef = useRef(0);
  const [translateX, setTranslateX] = useState(0);

  const SWIPE_THRESHOLD = 50; 

  // Xử lý phát âm thanh
  const handleSpeak = useCallback(async () => {
    if (isSpeaking) return;

    if (cachedAudioUrl && cachedAudioUrl !== 'loading') {
        setIsSpeaking(true);
        const audio = new Audio(cachedAudioUrl);
        audio.onended = () => setIsSpeaking(false);
        audio.play().catch(e => {
            console.error("Lỗi phát âm thanh từ cache:", e);
            setIsSpeaking(false);
        });
    } else {
        await handleSpeakFallback(word, setIsSpeaking);
    }
  }, [isSpeaking, cachedAudioUrl, handleSpeakFallback, word]);


  // Xử lý lật thẻ
  const handleFlip = useCallback(() => {
    setIsRevealed((prev) => {
        if (!prev) { 
            onReveal(); 
        }
        return !prev; 
    });
  }, [onReveal]);

  // ĐÃ LOẠI BỎ: handlePrevButton và handleNextButton
  // Vì người dùng sẽ chỉ sử dụng swipe

  // ===============================================
  // LOGIC ĐÁNH DẤU VÀ CHUYỂN THẺ (CẬP NHẬT: KHÔNG TỰ ĐỘNG CHUYỂN THẺ SAU KHI ĐÁNH DẤU)
  // ===============================================
  const handleMark = useCallback((mastered) => {
      if (!isRevealed) return; // Chỉ cho phép đánh dấu khi thẻ đã lật
      handleMastered(mastered); // Gọi hàm cập nhật trạng thái
      
      // KHÔI PHỤC: Tự động chuyển thẻ sau khi đánh dấu.
      setIsRevealed(false); // Lật thẻ lại
      handleNext(); // Chuyển sang thẻ tiếp theo
  }, [isRevealed, handleMastered, handleNext]); // Thêm handleNext vào dependency array
  
  
  // ===============================================
  // LOGIC SWIPE/TOUCH 
  // ===============================================

  const handleTouchStart = (e) => {
    // CHỈ XỬ LÝ VUỐT NẾU THẺ ĐÃ ĐƯỢC LẬT (isRevealed)
    if (!isRevealed) return;
    
    // Đảm bảo cardRef.current tồn tại trước khi truy cập style
    if (cardRef.current) {
        cardRef.current.style.transition = 'none'; 
    }
    startXRef.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    if (!isRevealed) return;

    const diffX = e.touches[0].clientX - startXRef.current;
    
    let newTranslateX = diffX;
    
    // Giới hạn độ kéo ở thẻ đầu/cuối
    if (isFirst && diffX > 0) {
        newTranslateX = diffX / 3; 
    } else if (isLast && diffX < 0) {
        newTranslateX = diffX / 3; 
    }
    
    setTranslateX(newTranslateX);
  };

  const handleTouchEnd = () => {
    if (!isRevealed) return;

    const finalTranslateX = translateX;
    
    if (cardRef.current) {
        cardRef.current.style.transition = 'transform 0.3s ease-in-out';
    }

    // Vuốt sang trái (Chuyển sang thẻ TIẾP THEO)
    if (finalTranslateX < -SWIPE_THRESHOLD) {
      if (!isLast) {
          setTranslateX(0); 
          // Chuyển thẻ bằng swipe
          handleNext(); // Vẫn gọi handleNext từ props
      } else {
          setTranslateX(0); 
      }
    } 
    // Vuốt sang phải (Chuyển sang thẻ TRƯỚC ĐÓ)
    else if (finalTranslateX > SWIPE_THRESHOLD) {
      if (!isFirst) {
          setTranslateX(0); 
          handlePrev(); // Vẫn gọi handlePrev từ props
      } else {
          setTranslateX(0); 
      }
    }
    // Nếu không đủ ngưỡng vuốt, thẻ sẽ quay về 0
    else {
        setTranslateX(0); 
    }
  };
  
  // Xóa transform và isRevealed khi thẻ thay đổi
  useEffect(() => {
      setTranslateX(0);
      setIsRevealed(false); 
  }, [word]);


  return (
    <div className="flex flex-col h-full p-6 space-y-6">
      
      {/* FLASHCARD CONTAINER */}
      <div className="flex-grow flashcard-scene">
        
        {/* FLASHCARD CONTAINER - áp dụng transform để kéo theo ngón tay */}
        <div 
          ref={cardRef}
          className={`flashcard-container shadow-xl transition duration-300 ${isRevealed ? 'is-revealed' : ''}`}
          onClick={handleFlip} 
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          // Áp dụng transform cho cả hiệu ứng kéo và lật
          style={{ transform: `translateX(${translateX}px) ${isRevealed ? 'rotateY(180deg)' : 'rotateY(0deg)'}` }}
        >
          
          {/* MẶT TRƯỚC (FRONT) */}
          <div className="flashcard-face flashcard-front cursor-pointer">
            <p className="text-sm font-semibold text-indigo-500 mb-2">TỪ VỰNG HÔM NAY</p>
            
            {/* TỪ VỰNG & NÚT PHÁT ÂM */}
            <h1 className="text-6xl font-extrabold text-indigo-900 mb-2 flex items-center justify-center">
              {word}
              {/* NÚT PHÁT ÂM THANH */}
              <button 
                onClick={(e) => { e.stopPropagation(); handleSpeak(); }} 
                className={`ml-4 p-3 rounded-full transition duration-150 shadow-md ${isSpeaking ? 'bg-red-200 text-red-700 animate-pulse' : 'bg-indigo-200 text-indigo-700 hover:bg-indigo-300'}`}
                title="Nghe phát âm"
                disabled={isSpeaking}
              >
                {isSpeaking ? <Loader className="w-6 h-6 animate-spin" /> : <Volume2 className="w-6 h-6" />}
              </button>
            </h1>
            
            {/* PHIÊN ÂM */}
            <p className="text-3xl font-light text-indigo-500 mb-6 tracking-wide">
                {phonetic}
            </p>

            {/* Thông tin Chủ đề/Cấp độ */}
            <div className="absolute bottom-6 left-6 right-6 p-3 bg-indigo-100 rounded-xl shadow-inner text-center">
                <span className="text-sm font-semibold text-indigo-700">Chủ đề: {topic} / Cấp độ: {level}</span>
            </div>
          </div>

          {/* MẶT SAU (BACK) */}
          <div className="flashcard-face flashcard-back flex-col items-start text-left">
            <p className="text-sm font-semibold text-teal-700 mb-4 text-center w-full">NGHĨA VÀ VÍ DỤ</p>
            
            <div className="bg-white p-4 rounded-xl shadow-md border border-teal-100 w-full mb-4">
              <p className="text-xl font-bold text-teal-600 mb-1">Nghĩa:</p>
              <p className="text-lg text-gray-700">{meaning}</p>
            </div>
            
            <div className="bg-white p-4 rounded-xl shadow-md border border-teal-100 w-full">
              <p className="text-xl font-bold text-teal-600 mb-1">Ví dụ (EN):</p>
              <p className="text-sm italic text-gray-500 mb-3">"{example}"</p>
              
              <div className="border-t border-gray-100 my-2"></div> 
              
              <p className="text-xl font-bold text-teal-600 mb-1 mt-3">Ví dụ (VN):</p>
              <p className="text-base text-gray-700">"{exampleVn}"</p>
            </div>
          </div>
        </div>
        
      </div>
      
      {/* KHU VỰC NÚT ĐÁNH GIÁ (GIỮ NGUYÊN) */}
      <div className="mt-6 flex flex-col space-y-4">
          
          {/* ĐÃ XÓA: HÀNG 1: NÚT ĐIỀU HƯỚNG TRƯỚC/SAU NHỎ HƠN */}
          {/* Đã xóa khối này:
          <div className="flex justify-center space-x-6">
              <button 
                  onClick={handlePrevButton}
                  className={`p-3 rounded-full transition duration-200 shadow-lg border-2 border-indigo-400 
                      ${isFirst ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-indigo-100 text-indigo-600 hover:bg-indigo-200'}`}
                  title="Thẻ trước"
                  disabled={isFirst}
              >
                  <ArrowLeft className="w-5 h-5"/>
              </button>
              <button 
                  onClick={handleNextButton}
                  className={`p-3 rounded-full transition duration-200 shadow-lg border-2 border-teal-400
                      ${isLast ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-teal-100 text-teal-600 hover:bg-teal-200'}`}
                  title="Thẻ tiếp theo"
                  disabled={isLast}
              >
                  <ArrowRight className="w-5 h-5"/>
              </button>
          </div>
          */}
          
          {/* HÀNG 2: NÚT ĐÁNH GIÁ */}
          <div className="flex justify-between space-x-4">
            
            {/* Nút CHƯA NHỚ (Học lại) */}
            <button 
              onClick={() => handleMark(false)}
              className={`flex-1 py-4 text-white font-extrabold rounded-full transition duration-300 ease-in-out shadow-lg transform hover:scale-105 ${isRevealed ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-400 cursor-not-allowed'}`}
              disabled={!isRevealed}
            >
              <X className="inline mr-2 w-5 h-5"/> Chưa Nhớ
            </button>

            {/* Nút ĐÃ NHỚ (Đã thuộc) */}
            <button 
              onClick={() => handleMark(true)}
              className={`flex-1 py-4 text-white font-extrabold rounded-full transition duration-300 ease-in-out shadow-lg transform hover:scale-105 ${isRevealed ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-400 cursor-not-allowed'}`}
              disabled={!isRevealed}
            >
              <Check className="inline mr-2 w-5 h-5"/> Đã Nhớ
            </button>
          </div>
      </div>
    </div>
  );
};

// Component chính của ứng dụng
const App = () => {
  // FIREBASE STATES
  const [db, setDb] = useState(null);
  const [userId, setUserId] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  
  // APP STATES
  const [vocabulary, setVocabulary] = useState([]); // Từ vựng tải từ Firestore
  const [currentIndex, setCurrentIndex] = useState(0);
  const [page, setPage] = useState('flashcards');

  // Topic và Level Filter
  const [selectedLevel, setSelectedLevel] = useState('A1/A2'); // Mặc định A1/A2
  const [selectedTopic, setSelectedTopic] = useState('Tất cả (A1/A2)'); // Mặc định 'Tất cả'
  // NEW: Filter theo trạng thái ôn tập: 'ALL', 'MASTERED', 'TO_REVIEW'
  const [selectedReviewStatus, setSelectedReviewStatus] = useState('ALL'); 

  // Audio Cache
  const [audioCache, setAudioCache] = useState({}); // { 'word': 'blob:http://...' }
  const [isPrefetching, setIsPrefetching] = useState(false);

  // ************************************************************
  // FUNCTION: TTS API CALL (BASE) (Giữ nguyên)
  // ************************************************************

  const getTtsAudioUrl = useCallback(async (text) => {
    const apiKey = ""; 
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`;

    const payload = {
        contents: [{
            parts: [{ text: text }]
        }],
        generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: "Iapetus" } } 
            }
        },
        model: "gemini-2.5-flash-preview-tts"
    };

    let retries = 0;
    const maxRetries = 3;

    while (retries < maxRetries) {
        try {
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                const result = await response.json();
                const part = result?.candidates?.[0]?.content?.parts?.[0];
                const audioData = part?.inlineData?.data;
                const mimeType = part?.inlineData?.mimeType;

                if (audioData && mimeType && mimeType.startsWith("audio/")) {
                    const match = mimeType.match(/rate=(\d+)/);
                    const sampleRate = match ? parseInt(match[1], 10) : 24000;
                    
                    const pcmData = base64ToArrayBuffer(audioData);
                    const pcm16 = new Int16Array(pcmData);
                    const wavBlob = pcmToWav(pcm16, sampleRate);
                    return URL.createObjectURL(wavBlob); 
                } 
                console.warn(`[TTS] Không nhận được dữ liệu âm thanh từ: ${text}`);
                return null;
            } else if (response.status === 429 && retries < maxRetries - 1) {
                const delay = Math.pow(2, retries) * 1000;
                await new Promise(resolve => setTimeout(resolve, delay));
                retries++;
            } else {
                console.error(`[TTS] Lỗi API TTS: ${response.status} ${response.statusText} cho từ: ${text}`);
                break; 
            }
        } catch (error) {
            console.error(`[TTS] Lỗi fetch TTS cho từ ${text}:`, error);
            break;
        }
    }
    return null;
  }, []);

  // ************************************************************
  // FUNCTION: AUDIO PREFETCHING (Giữ nguyên)
  // ************************************************************
  const prefetchAudio = useCallback(async (word) => {
    if (!word || audioCache[word]) return; 

    setAudioCache(prev => ({ ...prev, [word]: 'loading' }));

    const url = await getTtsAudioUrl(word);

    setAudioCache(prev => {
        const newCache = { ...prev };
        if (url) {
            newCache[word] = url;
        } else {
             delete newCache[word]; 
        }
        return newCache;
    });
  }, [audioCache, getTtsAudioUrl]);

  // ************************************************************
  // FALLBACK SPEAKING FUNCTION (Giữ nguyên)
  // ************************************************************
  const handleSpeakFallback = useCallback(async (word, setIsSpeaking) => {
    setIsSpeaking(true);
    const url = await getTtsAudioUrl(word);
    
    if (url) {
        setAudioCache(prev => ({ ...prev, [word]: url })); 
        
        const audio = new Audio(url);
        audio.onended = () => {
            setIsSpeaking(false);
        };
        audio.play().catch(e => {
            console.error("Lỗi phát âm thanh fallback:", e);
            setIsSpeaking(false);
        });
    } else {
        setIsSpeaking(false);
    }
  }, [getTtsAudioUrl]);


  // ************************************************************
  // EFFECT 1: INITIALIZE FIREBASE & AUTHENTICATION (Giữ nguyên)
  // ************************************************************
  useEffect(() => {
    if (Object.keys(firebaseConfig).length === 0) {
        console.error("Lỗi: Firebase config không tồn tại.");
        setVocabulary(staticVocabularyData); 
        setIsAuthReady(true);
        return;
    }

    try {
        const app = initializeApp(firebaseConfig);
        const firestore = getFirestore(app);
        const authService = getAuth(app);
        setDb(firestore);

        const authenticate = async () => {
            try {
                if (initialAuthToken) {
                    await signInWithCustomToken(authService, initialAuthToken);
                } else {
                    await signInAnonymously(authService);
                }
                const currentUserId = authService.currentUser?.uid || crypto.randomUUID();
                setUserId(currentUserId);
                setIsAuthReady(true);
                console.log("Firebase đã khởi tạo. User ID:", currentUserId);
            } catch (error) {
                console.error("Lỗi xác thực Firebase:", error);
                setUserId(crypto.randomUUID()); 
                setIsAuthReady(true); 
            }
        };
        authenticate();
    } catch (e) {
        console.error("Lỗi khởi tạo Firebase App:", e);
        setIsAuthReady(true);
    }
  }, []);


  // ************************************************************
  // EFFECT 2: FETCH/LISTEN TO VOCABULARY DATA (ON SNAPSHOT) (Giữ nguyên)
  // ************************************************************
  useEffect(() => {
    if (db && userId) {
        const vocabCollectionPath = `artifacts/${appId}/users/${userId}/vocabulary`;
        const vocabCollectionRef = collection(db, vocabCollectionPath);

        const checkAndSeedData = async () => {
            try {
                const querySnapshot = await getDocs(vocabCollectionRef);
                if (querySnapshot.empty) {
                    console.log("Chưa có từ vựng. Đang thêm dữ liệu mẫu...");
                    
                    const seedingPromises = staticVocabularyData.map(word => {
                        const newDocRef = doc(vocabCollectionRef);
                        return setDoc(newDocRef, { ...word, createdAt: new Date() });
                    });
                    await Promise.all(seedingPromises);
                    console.log("Đã thêm dữ liệu mẫu thành công.");
                }
            } catch (error) {
                console.error("Lỗi khi kiểm tra/thêm dữ liệu mẫu:", error);
            }
        };

        checkAndSeedData(); 

        const q = query(vocabCollectionRef);
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedVocabulary = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setVocabulary(fetchedVocabulary.sort((a, b) => a.word.localeCompare(b.word))); 
            console.log("Dữ liệu từ vựng được cập nhật:", fetchedVocabulary.length, "từ đã tải.");
        }, (error) => {
            console.error("Lỗi tải dữ liệu thời gian thực:", error);
        });

        return () => unsubscribe();
    }
    return () => {
        // Thu hồi các URL audio khi component unmounts hoặc dependencies thay đổi
        Object.values(audioCache).forEach(url => {
            if (url && url !== 'loading') URL.revokeObjectURL(url);
        });
    };
  }, [db, userId, audioCache]); 
  
  // Logic hiển thị từ vựng hiện tại
  const filteredVocabulary = useMemo(() => {
    const isTopicAll = selectedTopic.startsWith('Tất cả');
    
    // 1. Lọc theo Cấp độ (Level)
    let result = vocabulary.filter(item => 
        item.level === selectedLevel
    );
    
    // 2. Lọc theo Chủ đề (Topic)
    if (!isTopicAll) {
        result = result.filter(item => item.topic === selectedTopic);
    }
    
    // 3. Lọc theo Trạng thái ôn tập (Review Status) - NEW
    if (selectedReviewStatus === 'MASTERED') {
        result = result.filter(item => item.mastered);
    } else if (selectedReviewStatus === 'TO_REVIEW') {
        result = result.filter(item => !item.mastered);
    }

    return result;
  }, [vocabulary, selectedLevel, selectedTopic, selectedReviewStatus]); // THÊM selectedReviewStatus DEPENDENCY
  
  // Từ vựng đang được hiển thị
  const currentCard = useMemo(() => filteredVocabulary[currentIndex], [currentIndex, filteredVocabulary]);


  // ************************************************************
  // LOGIC CẬP NHẬT TRẠNG THÁI MASTERED CỦA TỪ VỰNG (Giữ nguyên)
  // ************************************************************

  const handleMastered = useCallback(async (masteredStatus) => {
      // Đảm bảo currentCard đã được tính toán
      if (!db || !userId || !currentCard || !currentCard.id) {
          console.error("Lỗi: Không thể cập nhật trạng thái vì thiếu DB/UserID/CardID hoặc currentCard.");
          return;
      }
      
      const cardId = currentCard.id;
      const vocabDocPath = `artifacts/${appId}/users/${userId}/vocabulary/${cardId}`;
      const vocabDocRef = doc(db, vocabDocPath);
      
      try {
          await updateDoc(vocabDocRef, {
              mastered: masteredStatus,
              lastReviewed: new Date(),
          });
          console.log(`Đã cập nhật từ "${currentCard.word}" thành mastered: ${masteredStatus}`);
      } catch (error) {
          console.error(`Lỗi cập nhật trạng thái mastered cho từ ${currentCard.word}:`, error);
      }
  }, [db, userId, currentCard]); 


  // ************************************************************
  // LOGIC LỌC TỪ VỰNG & FLASHCARD (Giữ nguyên)
  // ************************************************************

  // Cập nhật chỉ mục nếu danh sách lọc thay đổi HOẶC TRẠNG THÁI LỌC MỚI THAY ĐỔI
  useEffect(() => {
      setCurrentIndex(0);
      
      // Đảm bảo topic "Tất cả" khớp với level khi level thay đổi
      if (TOPICS_BY_LEVEL[selectedLevel] && !TOPICS_BY_LEVEL[selectedLevel].includes(selectedTopic)) {
          setSelectedTopic(TOPICS_BY_LEVEL[selectedLevel][0]);
      }
      
  }, [selectedLevel, selectedTopic, filteredVocabulary.length, selectedReviewStatus]);


  // Logic chuyển thẻ tiếp theo (Cho cả nút bấm và Swipe Left)
  const nextCard = useCallback(() => {
    if (filteredVocabulary.length > 0) {
      // Chuyển sang thẻ tiếp theo, quay vòng nếu là thẻ cuối
      setCurrentIndex((prevIndex) => (prevIndex + 1) % filteredVocabulary.length);
    }
  }, [filteredVocabulary.length]);
  
  // Logic chuyển thẻ về trước (Cho Swipe Right)
  const prevCard = useCallback(() => {
      if (filteredVocabulary.length > 0) {
        // Chuyển về thẻ trước đó, quay vòng nếu là thẻ đầu
        setCurrentIndex((prevIndex) => 
          prevIndex === 0 ? filteredVocabulary.length - 1 : prevIndex - 1
        );
      }
  }, [filteredVocabulary.length]);


  // ************************************************************
  // EFFECT 3: PREFETCH CURRENT AND NEXT CARD (Giữ nguyên)
  // ************************************************************
  useEffect(() => {
    if (filteredVocabulary.length === 0) return;
    
    setIsPrefetching(true);
    
    // 1. Prefetch từ hiện tại
    const currentWord = filteredVocabulary[currentIndex]?.word;
    if (currentWord) {
        prefetchAudio(currentWord);
    }
    
    // 2. Prefetch từ tiếp theo
    const nextIndex = (currentIndex + 1) % filteredVocabulary.length;
    const nextWord = filteredVocabulary[nextIndex]?.word;
    if (nextWord) {
        prefetchAudio(nextWord);
    }
    
    const timeout = setTimeout(() => setIsPrefetching(false), 500);
    return () => clearTimeout(timeout);

  }, [filteredVocabulary, currentIndex, prefetchAudio]); 

  // Ghi log khi lật thẻ
  const handleReveal = useCallback(() => {
    if (currentCard) {
        console.log('Người dùng đã xem nghĩa của từ:', currentCard.word);
    }
  }, [currentCard]);

  // Thống kê
  const wordsMasteredCount = useMemo(() => vocabulary.filter(w => w.mastered).length, [vocabulary]);
  
  // Tách từ vựng đã nhớ và chưa nhớ
  const wordsToReview = useMemo(() => vocabulary.filter(w => !w.mastered), [vocabulary]);
  const wordsMastered = useMemo(() => vocabulary.filter(w => w.mastered), [vocabulary]);


  // Màn hình loading khi đang xác thực hoặc tải dữ liệu
  if (!isAuthReady || vocabulary.length === 0) {
    return (
        <div className="min-h-screen bg-gray-100 p-4 flex justify-center items-center">
            <div className="text-center p-8 bg-white rounded-xl shadow-2xl">
                <Loader className="animate-spin w-12 h-12 text-indigo-600 mx-auto mb-4"/>
                <p className="text-lg text-indigo-700 font-semibold">Đang tải ứng dụng và từ vựng...</p>
                <p className="text-sm text-gray-500 mt-1">User ID: {userId || "Đang xác thực"}</p>
            </div>
        </div>
    );
  }

  // Bộ điều hướng (NavBar) (Giữ nguyên)
  const NavBar = () => (
    <div className="h-16 bg-white border-t border-gray-200 flex justify-around items-center shadow-md">
      <button 
        onClick={() => setPage('home')}
        className={`flex flex-col items-center py-2 px-4 transition duration-200 ${page === 'home' || page === 'vocabularyList' ? 'text-indigo-600' : 'text-gray-400 hover:text-indigo-400'}`}
      >
        <Home className="w-6 h-6"/>
        <span className="text-xs font-medium">Trang Chủ</span>
      </button>
      <button 
        onClick={() => setPage('flashcards')}
        className={`flex flex-col items-center py-2 px-4 transition duration-200 ${page === 'flashcards' ? 'text-indigo-600' : 'text-gray-400 hover:text-indigo-400'}`}
      >
        <Zap className="w-6 h-6"/>
        <span className="text-xs font-medium">Flashcard</span>
      </button>
      <button 
        onClick={() => setPage('stats')}
        className={`flex flex-col items-center py-2 px-4 transition duration-200 ${page === 'stats' ? 'text-indigo-600' : 'text-gray-400 hover:text-indigo-400'}`}
      >
        <RefreshCcw className="w-6 h-6"/>
        <span className="text-xs font-medium">Thống Kê</span>
      </button>
    </div>
  );
  
  // Header của ứng dụng (ĐÃ CẬP NHẬT MÀU VÀ XÓA ICON INFO)
  const AppHeader = ({ title }) => (
    <div className="sticky top-0 w-full bg-teal-600 text-white p-4 shadow-xl flex justify-between items-center z-10">
        <h2 className="text-2xl font-bold">{title}</h2>
    </div>
  );

  // Màn hình Trang Chủ
  const HomeScreen = () => {
    
    const quickActions = [
      { id: 1, icon: '💡', title: 'Ôn tập nhanh', color: 'bg-pink-100 border-pink-400', hoverColor: 'hover:bg-pink-200', text: 'text-pink-700', action: () => setPage('flashcards') },
      { id: 2, icon: '➕', title: 'Thêm từ mới', color: 'bg-indigo-100 border-indigo-400', hoverColor: 'hover:bg-indigo-200', text: 'text-indigo-700', action: () => console.log('Thêm từ') },
      { id: 3, icon: '📜', title: 'Bộ từ vựng', color: 'bg-teal-100 border-teal-400', hoverColor: 'hover:bg-teal-200', text: 'text-teal-700', action: () => setPage('vocabularyList') },
    ];
      
    // Component hiển thị danh sách từ vựng nhỏ gọn
    const VocabListSummary = ({ title, words, isMastered, onClick }) => (
        <div 
            onClick={onClick} 
            // ĐÃ THAY ĐỔI: Tăng h-full cho container bên ngoài
            className={`p-4 rounded-xl shadow-lg border h-full flex flex-col cursor-pointer transition duration-200 hover:shadow-xl hover:bg-opacity-80
                ${isMastered ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}`}
        >
            <div className="flex justify-between items-center mb-2 border-b pb-2">
                <h4 className={`text-lg font-bold ${isMastered ? 'text-green-700' : 'text-yellow-700'} flex items-center`}>
                    {isMastered ? <Check className="w-5 h-5 mr-2"/> : <BookOpen className="w-5 h-5 mr-2"/>}
                    {title} ({words.length})
                </h4>
            </div>
            {/* ĐÃ THAY ĐỔI: Tăng max-h để hiển thị nhiều nội dung hơn, làm cho chiều cao cột ít bị ảnh hưởng bởi độ dài nội dung. */}
            <div className="flex-grow overflow-y-auto max-h-48 space-y-1"> 
                {words.slice(0, 10).map((word, index) => (
                    <div key={index} className="flex justify-between text-sm items-center">
                        <span className="font-medium text-gray-800">{word.word}</span>
                        <span className={`text-xs ${isMastered ? 'text-green-500' : 'text-yellow-500'}`}>{word.level}</span>
                    </div>
                ))}
                {words.length > 10 && (
                    <p className="text-xs text-center text-gray-500 italic mt-2">... và {words.length - 10} từ khác</p>
                )}
                {words.length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-2">Chưa có từ nào ở trạng thái này!</p>
                )}
            </div>
        </div>
    );
    
    return (
        <div className="p-6 flex flex-col items-center justify-start flex-grow text-center">
          <h3 className="text-3xl font-bold text-indigo-700 mb-4">Chào mừng trở lại!</h3>
          <p className="text-gray-600 mb-8">Bạn đã học **{wordsMasteredCount}** từ trong tổng số **{vocabulary.length}** từ.</p>
          
          {/* Thanh Tiến độ học tập */}
          <div className="bg-teal-100 p-4 rounded-xl shadow-lg w-full mb-8">
            <p className="text-sm font-semibold text-teal-700">Tiến độ học tập</p>
            <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2">
              <div 
                className="bg-teal-500 h-2.5 rounded-full" 
                style={{width: `${(wordsMasteredCount / vocabulary.length) * 100}%`}}
              ></div>
            </div>
            <p className="text-sm text-teal-700 mt-1">{wordsMasteredCount} / {vocabulary.length} từ đã thuộc</p>
          </div>

          {/* KHU VỰC THEO DÕI TỪ VỰNG MỚI (ĐÃ THAY ĐỔI H-48 THÀNH H-64) */}
          <h3 className="text-xl font-bold text-indigo-700 mb-4 w-full text-left flex items-center">
             <ClipboardList className="w-6 h-6 mr-2"/> Theo Dõi Trạng Thái
          </h3>
          {/* ĐÃ THAY ĐỔI: h-48 thành h-64 để đồng bộ chiều cao và fix lỗi lệch */}
          <div className="w-full flex space-x-4 mb-8 h-64"> 
              {/* Cột 1: Từ vựng Cần Ôn */}
              <div className="flex-1 h-full"> {/* ĐÃ THÊM h-full */}
                  <VocabListSummary 
                      title="Cần Ôn" 
                      words={wordsToReview} 
                      isMastered={false}
                      onClick={() => { 
                          setSelectedReviewStatus('TO_REVIEW');
                          setCurrentIndex(0);
                          setPage('vocabularyList');
                      }}
                  />
              </div>
              {/* Cột 2: Từ vựng Đã Thuộc */}
              <div className="flex-1 h-full"> {/* ĐÃ THÊM h-full */}
                  <VocabListSummary 
                      title="Đã Thuộc" 
                      words={wordsMastered} 
                      isMastered={true}
                      onClick={() => { 
                          setSelectedReviewStatus('MASTERED');
                          setCurrentIndex(0);
                          setPage('vocabularyList');
                      }}
                  />
              </div>
          </div>
          
          {/* KHỐI VUÔNG XOAY 45 ĐỘ */}
          <h3 className="text-xl font-bold text-indigo-700 mb-4 text-left w-full">Thao tác nhanh</h3>
          <div className="w-full flex py-6 items-center justify-center">
              {quickActions.map((action, index) => (
                  <div 
                      key={action.id} 
                      className="flex-shrink-0 w-32 h-32 relative transform rotate-45 transition duration-300 hover:scale-105 active:scale-95"
                      style={{ margin: '0 0.5rem' }} 
                      onClick={action.action}
                  >
                      <div 
                          // SỬ DỤNG CÁC LỚP MÀU CỐ ĐỊNH TỪ ACTION OBJECT
                          className={`absolute inset-0 ${action.color} rounded-xl shadow-lg transition duration-300 transform`}
                      ></div>
                      
                      <div className="absolute inset-0 flex flex-col items-center justify-center transform -rotate-45 text-center p-2 cursor-pointer">
                          <span className="text-4xl mb-1">{action.icon}</span>
                          <span className={`text-xs font-semibold leading-tight mt-1 ${action.text}`}>{action.title}</span>
                      </div>
                  </div>
              ))}
          </div>
          
          <div className="mt-8 w-full">
            <p className="text-xs text-gray-400 mb-4">User ID của bạn: **{userId}**</p>

            <button 
              onClick={() => setPage('flashcards')}
              className="w-full py-4 bg-indigo-500 text-white font-bold rounded-xl text-lg shadow-xl hover:bg-indigo-600 transition duration-200 transform hover:-translate-y-0.5"
            >
              Bắt Đầu Học Ngay
            </button>
          </div>
        </div>
    );
  };

  // MÀN HÌNH DANH SÁCH TỪ VỰNG
  const VocabularyListScreen = () => {
    // Định nghĩa các cấp độ CEFR
    const levels = ['A1/A2', 'B1/B2', 'C1/C2'];
    
    // Danh sách chủ đề khả dụng cho cấp độ hiện tại
    const availableTopics = TOPICS_BY_LEVEL[selectedLevel] || ['Tất cả'];
    
    // Khai báo các biến trạng thái lọc để sử dụng trong các hàm tính toán - BỔ SUNG
    const isCurrentTopicAll = selectedTopic.startsWith('Tất cả'); 
    const isStatusAll = selectedReviewStatus === 'ALL'; 
    const isStatusMastered = selectedReviewStatus === 'MASTERED'; 

    // CÁC HÀM XỬ LÝ SỰ KIỆN
    const handleLevelChange = (level) => {
        setSelectedLevel(level);
        setSelectedReviewStatus('ALL'); // Reset trạng thái ôn tập khi đổi cấp độ
        // Tự động chuyển sang 'Tất cả' của cấp độ mới
        setSelectedTopic(TOPICS_BY_LEVEL[level][0] || 'Tất cả'); 
    };

    const handleTopicChange = (topic) => {
        setSelectedTopic(topic);
        setSelectedReviewStatus('ALL'); // Reset trạng thái ôn tập khi đổi chủ đề
    };

    // NEW: Nút lọc trạng thái
    const reviewStatuses = [
        { status: 'ALL', label: 'Tất cả từ vựng' },
        { status: 'TO_REVIEW', label: 'Cần Ôn' },
        { status: 'MASTERED', label: 'Đã Thuộc' },
    ];
    
    const handleStatusChange = (status) => {
        setSelectedReviewStatus(status);
        setCurrentIndex(0);
    };


    return (
        <div className="p-6 flex flex-col items-center flex-grow">
            <div className="w-full mb-6">
                <button 
                    onClick={() => {
                        setPage('home');
                        setSelectedReviewStatus('ALL'); // Reset bộ lọc về mặc định khi quay về Home
                    }}
                    className="p-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition duration-150 flex items-center shadow-md"
                >
                    <ArrowLeft className="w-5 h-5 mr-2"/> Quay Lại Trang Chủ
                </button>
            </div>
            
            <h3 className="text-3xl font-bold text-teal-700 mb-4 w-full text-left">Bộ Từ Vựng Của Bạn</h3>
            
            {/* 0. THANH CHỌN TRẠNG THÁI ÔN TẬP (Review Status Tabs) - FIXED COUNT */}
            <div className="flex justify-between p-1 bg-gray-100 rounded-xl shadow-inner w-full mb-6">
                {reviewStatuses.map(({ status, label }) => {
                    // FIX 1: Tính toán số lượng cho Review Status Tabs, bao gồm cả Level và Topic đang chọn.
                    const count = vocabulary.filter(item => 
                        item.level === selectedLevel && 
                        (isCurrentTopicAll || item.topic === selectedTopic) && // <-- ĐÃ THÊM LỌC THEO CHỦ ĐỀ
                        (status === 'ALL' || (status === 'MASTERED' ? item.mastered : !item.mastered))
                    ).length;

                    return (
                        <button
                            key={status}
                            onClick={() => handleStatusChange(status)}
                            className={`
                                flex-1 py-2 text-sm font-semibold rounded-lg transition duration-200 flex items-center justify-center
                                ${selectedReviewStatus === status 
                                    ? 'bg-indigo-600 text-white shadow-md' 
                                    : 'text-gray-600 hover:bg-gray-200'
                                }
                            `}
                        >
                            {label} <span className="text-xs font-bold ml-1 opacity-70">
                                ({count})
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* 1. THANH CHỌN CẤP ĐỘ (Level Tabs) */}
            <div className="flex justify-between p-1 bg-gray-100 rounded-xl shadow-inner w-full mb-4">
                {levels.map((level) => (
                    <button
                        key={level}
                        onClick={() => handleLevelChange(level)}
                        className={`
                            flex-1 py-2 text-sm font-semibold rounded-lg transition duration-200 
                            ${selectedLevel === level 
                                ? 'bg-teal-500 text-white shadow-md' 
                                : 'text-gray-600 hover:bg-gray-200'
                            }
                        `}
                    >
                        {level} ({vocabulary.filter(item => item.level === level).length})
                    </button>
                ))}
            </div>
            
            {/* 2. CHỌN CHỦ ĐỀ (Keyword Tags - Cuộn ngang) - FIXED COUNT */}
            <div className="w-full mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2 text-left">
                    Lọc theo Chủ đề:
                </label>
                <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-hide">
                    {availableTopics.map(topic => {
                        // FIX 2: Tính toán số lượng cho Topic Tags, bao gồm cả Level và Review Status đang chọn.
                        const count = vocabulary.filter(item => 
                            item.level === selectedLevel && 
                            (topic.startsWith('Tất cả') || item.topic === topic) &&
                            (isStatusAll || (isStatusMastered ? item.mastered : !item.mastered)) // <-- ĐÃ THÊM LỌC THEO TRẠNG THÁI
                        ).length;
                        
                        const isSelected = selectedTopic === topic;
                        
                        // Màu sắc dựa trên trạng thái và loại chủ đề
                        let tagClasses = 'flex-shrink-0 px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 shadow-md';
                        
                        if (isSelected) {
                            tagClasses += ' bg-indigo-600 text-white shadow-indigo-400/50 transform scale-105';
                        } else if (topic.startsWith('Tất cả')) {
                            tagClasses += ' bg-gray-200 text-gray-700 hover:bg-gray-300';
                        } else {
                            // Màu sắc khác nhau cho các tag thông thường
                            tagClasses += ' bg-indigo-100 text-indigo-700 hover:bg-indigo-200';
                        }
                        
                        return (
                            <button
                                key={topic}
                                onClick={() => handleTopicChange(topic)}
                                className={tagClasses}
                                // Giúp cho các thẻ nhỏ trên mobile dễ cuộn hơn
                                style={{minWidth: 'max-content'}} 
                            >
                                {topic} <span className="text-xs font-bold ml-1 opacity-70">({count})</span>
                            </button>
                        );
                    })}
                </div>
            </div>
            
            {/* Thanh hiển thị trạng thái lọc hiện tại */}
            <p className="text-md font-semibold text-gray-700 mb-4 w-full text-left">
                Lọc: 
                <span className="text-teal-600 font-bold">
                    {reviewStatuses.find(s => s.status === selectedReviewStatus)?.label} 
                    {selectedReviewStatus === 'ALL' ? '' : ' - '}
                    {selectedLevel}
                    {selectedTopic.startsWith('Tất cả') ? '' : ` - ${selectedTopic}`}
                </span>
                 ({filteredVocabulary.length} từ)
            </p>

            {/* Danh sách từ vựng được lọc */}
            <div className="w-full space-y-3 overflow-y-auto max-h-[40vh] pb-4">
                {filteredVocabulary.length > 0 ? (
                    filteredVocabulary.map((item) => (
                        <div key={item.id} className="p-4 bg-white border border-teal-100 rounded-xl shadow-md flex justify-between items-center transition hover:shadow-lg">
                            <div>
                                <p className="text-xl font-bold text-indigo-700">{item.word}</p>
                                <p className="text-sm font-light text-gray-500 mt-1">{item.phonetic}</p>
                                <p className="text-base text-gray-700 italic mt-2">Nghĩa: {item.meaning}</p>
                                <span className="text-xs font-medium text-teal-400 mt-1 block">Chủ đề: {item.topic || 'Chưa phân loại'}</span>
                            </div>
                            <span className={`px-3 py-1 text-xs font-semibold rounded-full min-w-[70px] text-center ${item.mastered ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                {item.mastered ? 'Đã Thuộc' : 'Cần Ôn'}
                            </span>
                        </div>
                    ))
                ) : (
                    <div className="p-6 text-center text-gray-500 bg-white rounded-xl shadow-inner">
                        <p>Không có từ vựng nào phù hợp với bộ lọc hiện tại.</p>
                        <p className="mt-2 text-sm">Hãy thử chọn **Tất cả từ vựng** hoặc chủ đề/cấp độ khác!</p>
                    </div>
                )}
            </div>
            
            {/* Nút để đi tới flashcard từ đây */}
            <button 
                onClick={() => setPage('flashcards')}
                className="mt-8 w-full py-3 bg-teal-500 text-white font-bold rounded-xl text-lg shadow-xl hover:bg-teal-600 transition duration-200 transform hover:-translate-y-0.5"
            >
                Bắt Đầu Ôn Tập ({filteredVocabulary.length} từ) <ArrowRight className="inline ml-2 w-5 h-5"/>
            </button>
        </div>
    );
  };
  
  // Màn hình Tạm Thời (Giữ nguyên)
  const PlaceholderScreen = ({ title }) => (
      <div className="p-6 flex flex-col items-center justify-center flex-grow text-center h-full">
          <Zap className="w-16 h-16 text-gray-400 mb-4"/>
          <h3 className="text-2xl font-bold text-gray-700 mb-2">{title}</h3>
          <p className="text-gray-500">Tính năng này đang được ông chú lập trình viên 20 năm kinh nghiệm phát triển thêm. Quay lại sau nha cháu!</p>
      </div>
  );

  // Logic hiển thị nội dung màn hình (Giữ nguyên)
  const renderContent = () => {
    
    const isFilteredEmpty = filteredVocabulary.length === 0;

    if (page === 'flashcards' && isFilteredEmpty) {
         return (
             <div className="p-6 flex flex-col items-center justify-center flex-grow text-center h-full">
                <Info className="w-16 h-16 text-yellow-500 mb-4"/>
                <h3 className="text-2xl font-bold text-gray-700 mb-2">Không có từ vựng</h3>
                <p className="text-gray-500">Bộ từ vựng **{selectedTopic}** hiện đang trống. Hãy quay lại **Bộ từ vựng** để thêm từ hoặc chọn chủ đề khác!</p>
                <button 
                    onClick={() => setPage('vocabularyList')}
                    className="mt-6 py-3 px-6 bg-yellow-500 text-white font-bold rounded-xl shadow-md hover:bg-yellow-600 transition duration-200"
                >
                    Đến Bộ Từ Vựng
                </button>
            </div>
        );
    }
    
    switch (page) {
      case 'home':
        return <HomeScreen />;
      case 'vocabularyList': 
        return <VocabularyListScreen />;
      case 'flashcards':
        if (currentCard) {
            // Truyền nextCard và prevCard vào Flashcard để xử lý SWIPE
            return (
              <Flashcard
                key={currentCard.id}
                word={currentCard.word}
                phonetic={currentCard.phonetic}
                meaning={currentCard.meaning}
                example={currentCard.example}
                exampleVn={currentCard.exampleVn}
                handleNext={nextCard} 
                handlePrev={prevCard} 
                onReveal={handleReveal}
                handleMastered={handleMastered} 
                cachedAudioUrl={audioCache[currentCard.word]}
                handleSpeakFallback={handleSpeakFallback}
                topic={currentCard.topic}
                level={currentCard.level}
                isFirst={currentIndex === 0}
                isLast={currentIndex === filteredVocabulary.length - 1}
              />
            );
        }
        return <PlaceholderScreen title="Đang Tải Thẻ Flashcard..." />;
      case 'stats':
        return <PlaceholderScreen title="Thống Kê Học Tập" />;
      default:
        return <HomeScreen />;
    }
  };

  return (
    // KHUNG CHÍNH - Toàn bộ màn hình, căn giữa nội dung
    <div className="min-h-screen bg-gray-100 w-full flex justify-center">
        {/* Vùng hiển thị Ứng dụng - Giới hạn chiều rộng, chiều cao đầy đủ */}
        <div className="w-full max-w-md h-screen bg-white flex flex-col shadow-xl">
            {/* Vùng nội dung cuộn được */}
            <div className="flex-grow overflow-y-auto">
                {renderContent()}
            </div>
            {/* NavBar nằm ở cuối */}
            <NavBar />
        </div>
    </div>
  );
};

export default App;

// CSS Animations & Flip Styles (Giữ nguyên)
const style = document.createElement('style');
style.innerHTML = `
/* Animation Fade In */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-fadeIn {
  animation: fadeIn 0.5s ease-out;
}

/* 3D Card Flip Styles */
.flashcard-scene {
    width: 100%;
    height: 100%;
    perspective: 1000px; 
    position: relative; 
}

.flashcard-container {
    position: relative;
    width: 100%;
    height: 100%;
    transition: transform 0.8s; 
    transform-style: preserve-3d; 
    border-radius: 1.5rem;
    cursor: pointer;
}

.is-revealed {
    transform: rotateY(180deg); 
}

.flashcard-face {
    position: absolute;
    width: 100%;
    height: 100%;
    backface-visibility: hidden; 
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    border-radius: 1.5rem;
    padding: 2rem;
    box-sizing: border-box;
}

.flashcard-front {
    background-color: #eef2ff; /* indigo-50 */
    border: 4px solid #c7d2fe; /* indigo-200 */
    transform: rotateY(0deg);
}

.flashcard-back {
    background-color: #f0fdf4; /* teal-50 */
    border: 4px solid #ccfbf1; /* teal-200 */
    transform: rotateY(180deg); 
    padding: 3rem 2rem; 
}

/* Ẩn thanh cuộn dọc (scrollbar) trên các thẻ từ khóa */
.scrollbar-hide {
    -ms-overflow-style: none;  /* IE and Edge */
    scrollbar-width: none;  /* Firefox */
}
.scrollbar-hide::-webkit-scrollbar {
    display: none; /* Chrome, Safari, Opera */
}
`;
document.head.appendChild(style);






