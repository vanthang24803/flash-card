import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  HelpCircle, 
  Search, 
  BarChart2, 
  Award, 
  Volume2, 
  Check, 
  X, 
  RotateCcw, 
  ChevronRight, 
  Sparkles, 
  BookMarked,
  Layers,
  CheckCircle2,
  Calendar,
  Flame,
  ArrowLeft,
  ChevronLeft,
  Volume1,
  Languages
} from 'lucide-react';

// Custom Japanese Text to Speech helper
const speakJapanese = (text) => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ja-JP';
    
    // Attempt to load Japanese voice
    const voices = window.speechSynthesis.getVoices();
    const jaVoice = voices.find(v => v.lang === 'ja-JP' || v.lang.startsWith('ja'));
    if (jaVoice) {
      utterance.voice = jaVoice;
    }
    
    utterance.rate = 0.85; // Slightly slower for better learning comprehension
    window.speechSynthesis.speak(utterance);
  }
};

export default function App() {
  // Database state
  const [db, setDb] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // App Navigation state
  // Tabs: 'home' | 'quiz' | 'search' | 'stats'
  const [currentTab, setCurrentTab] = useState('home');
  const [activeLesson, setActiveLesson] = useState(null);
  
  // Learning states: null | 'flashcard' | 'quiz' | 'summary'
  const [studyMode, setStudyMode] = useState(null);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionResults, setSessionResults] = useState({ known: [], review: [] });

  // Quiz states
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUnitFilter, setSelectedUnitFilter] = useState('all');

  // User translation preference
  const [languageMode, setLanguageMode] = useState('vi'); // 'vi' or 'en'

  // User progress states (persisted in LocalStorage)
  const [learnedWordIds, setLearnedWordIds] = useState(new Set());
  const [reviewWordIds, setReviewWordIds] = useState(new Set());
  const [streak, setStreak] = useState(1);
  const [studyStreakDates, setStudyStreakDates] = useState([]);

  // Swipe and Drag gesture states
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef(0);

  // Fetch db.json dynamically at runtime
  useEffect(() => {
    fetch('/db.json')
      .then(res => {
        if (!res.ok) {
          throw new Error('Could not load db.json. Make sure to copy db.json to public/ folder.');
        }
        return res.json();
      })
      .then(data => {
        setDb(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError(err.message);
        setLoading(false);
      });

    // Load progress from LocalStorage
    const savedLearned = localStorage.getItem('kachika_learned');
    const savedReview = localStorage.getItem('kachika_review');
    const savedStreak = localStorage.getItem('kachika_streak');
    const savedDates = localStorage.getItem('kachika_streak_dates');
    const savedLang = localStorage.getItem('kachika_lang');

    if (savedLearned) setLearnedWordIds(new Set(JSON.parse(savedLearned)));
    if (savedReview) setReviewWordIds(new Set(JSON.parse(savedReview)));
    if (savedStreak) setStreak(parseInt(savedStreak) || 1);
    if (savedDates) setStudyStreakDates(JSON.parse(savedDates));
    if (savedLang) setLanguageMode(savedLang);

    // Voice setup trigger
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  // Sync learned/review states with LocalStorage
  const updateProgress = (newLearned, newReview) => {
    if (newLearned) {
      setLearnedWordIds(newLearned);
      localStorage.setItem('kachika_learned', JSON.stringify(Array.from(newLearned)));
    }
    if (newReview) {
      setReviewWordIds(newReview);
      localStorage.setItem('kachika_review', JSON.stringify(Array.from(newReview)));
    }
  };

  // Mark study activity & update streak
  const recordStudySession = () => {
    const today = new Date().toDateString();
    if (!studyStreakDates.includes(today)) {
      const newDates = [...studyStreakDates, today];
      setStudyStreakDates(newDates);
      localStorage.setItem('kachika_streak_dates', JSON.stringify(newDates));

      // Calculate streak
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toDateString();

      if (studyStreakDates.includes(yesterdayStr)) {
        const newStreak = streak + 1;
        setStreak(newStreak);
        localStorage.setItem('kachika_streak', newStreak.toString());
      } else {
        setStreak(1);
        localStorage.setItem('kachika_streak', '1');
      }
    }
  };

  // Toggle Language Mode
  const toggleLanguage = () => {
    const nextLang = languageMode === 'vi' ? 'en' : 'vi';
    setLanguageMode(nextLang);
    localStorage.setItem('kachika_lang', nextLang);
  };

  // Start Flashcard Mode
  const startFlashcards = (lesson) => {
    setActiveLesson(lesson);
    setStudyMode('flashcard');
    setCurrentWordIndex(0);
    setIsFlipped(false);
    setSessionResults({ known: [], review: [] });
    // Speak first word kanji
    setTimeout(() => speakJapanese(lesson.words[0].kanji || lesson.words[0].reading), 500);
  };

  // Handle Flashcard Flip
  const handleCardFlip = () => {
    const word = activeLesson.words[currentWordIndex];
    if (!isFlipped) {
      speakJapanese(word.kanji || word.reading);
    }
    setIsFlipped(!isFlipped);
  };

  // Click handler that checks for dragging
  const handleCardClick = (e) => {
    if (Math.abs(dragOffset) > 8) return;
    handleCardFlip();
  };

  // Handle Card Grade ("Got It" or "Review")
  const handleCardGrade = (isKnown) => {
    const word = activeLesson.words[currentWordIndex];
    const newSessionResults = { ...sessionResults };
    
    if (isKnown) {
      newSessionResults.known.push(word.id);
      
      const newLearned = new Set(learnedWordIds);
      newLearned.add(word.id);
      const newReview = new Set(reviewWordIds);
      newReview.delete(word.id); // remove from review if they know it
      updateProgress(newLearned, newReview);
    } else {
      newSessionResults.review.push(word.id);
      
      const newLearned = new Set(learnedWordIds);
      newLearned.delete(word.id); // remove from learned if they need review
      const newReview = new Set(reviewWordIds);
      newReview.add(word.id);
      updateProgress(newLearned, newReview);
    }

    setSessionResults(newSessionResults);

    if (currentWordIndex < activeLesson.words.length - 1) {
      setIsFlipped(false);
      setCurrentWordIndex(prev => prev + 1);
      // Auto-speak next word's kanji
      const nextWord = activeLesson.words[currentWordIndex + 1];
      setTimeout(() => speakJapanese(nextWord.kanji || nextWord.reading), 400);
    } else {
      recordStudySession();
      setStudyMode('summary');
    }
  };

  // Navigate Previous Card
  const handlePrevCard = () => {
    if (currentWordIndex > 0) {
      setIsFlipped(false);
      setDragOffset(0);
      setCurrentWordIndex(prev => prev - 1);
      const prevWord = activeLesson.words[currentWordIndex - 1];
      setTimeout(() => speakJapanese(prevWord.kanji || prevWord.reading), 300);
    }
  };

  // Navigate Next Card (Skip)
  const handleNextCard = () => {
    if (currentWordIndex < activeLesson.words.length - 1) {
      setIsFlipped(false);
      setDragOffset(0);
      setCurrentWordIndex(prev => prev + 1);
      const nextWord = activeLesson.words[currentWordIndex + 1];
      setTimeout(() => speakJapanese(nextWord.kanji || nextWord.reading), 300);
    }
  };

  // Drag & Swipe gesture handlers
  const handleDragStart = (e) => {
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    startX.current = clientX;
    setIsDragging(true);
  };

  const handleDragMove = (e) => {
    if (!isDragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const offset = clientX - startX.current;
    
    // Smooth dampening for drag
    setDragOffset(offset);
  };

  const handleDragEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);

    // If swiped beyond threshold (120px)
    if (dragOffset > 120) {
      handleCardGrade(true); // Swipe Right -> Got It
    } else if (dragOffset < -120) {
      handleCardGrade(false); // Swipe Left -> Review Again
    }
    
    setDragOffset(0);
  };


  // Start Quiz Mode
  const startQuiz = (lesson) => {
    setActiveLesson(lesson);
    
    // Generate multiple choice questions
    const questions = lesson.words.map(word => {
      // Find 3 incorrect random words as distractors
      const allOtherWords = db.lessons
        .flatMap(l => l.words)
        .filter(w => w.id !== word.id);
      
      // Shuffle other words
      const shuffledOthers = [...allOtherWords].sort(() => 0.5 - Math.random());
      const distractors = shuffledOthers.slice(0, 3);
      
      // Determine question type: 0 = Kanji to Meaning, 1 = Kanji to Reading, 2 = Meaning to Kanji
      const questionType = Math.floor(Math.random() * 3);
      
      let questionText = '';
      let correctAnswer = '';
      let options = [];

      const getMeaning = (w) => languageMode === 'vi' ? w.meaningVietnamese : w.meaningEnglish;

      if (questionType === 0) {
        questionText = `Ý nghĩa của "${word.kanji || word.reading}" là gì?`;
        correctAnswer = getMeaning(word);
        options = [correctAnswer, ...distractors.map(d => getMeaning(d))];
      } else if (questionType === 1) {
        questionText = `Cách đọc Hiragana của "${word.kanji}"?`;
        correctAnswer = word.reading;
        options = [correctAnswer, ...distractors.map(d => d.reading)];
      } else {
        questionText = `Từ nào có nghĩa là: "${getMeaning(word)}"?`;
        correctAnswer = word.kanji || word.reading;
        options = [correctAnswer, ...distractors.map(d => d.kanji || d.reading)];
      }

      // Shuffle options
      options = options.sort(() => 0.5 - Math.random());

      return {
        word,
        questionText,
        options,
        correctAnswer,
        type: questionType
      };
    });

    setQuizQuestions(questions.sort(() => 0.5 - Math.random()));
    setCurrentQuestionIndex(0);
    setSelectedOptionIndex(null);
    setIsAnswerChecked(false);
    setQuizScore(0);
    setStudyMode('quiz');
  };

  // Handle Quiz Option Select
  const handleSelectOption = (index) => {
    if (isAnswerChecked) return;
    setSelectedOptionIndex(index);
  };

  // Check Quiz Answer
  const handleCheckAnswer = () => {
    if (selectedOptionIndex === null) return;
    
    const question = quizQuestions[currentQuestionIndex];
    const isCorrect = question.options[selectedOptionIndex] === question.correctAnswer;
    
    setIsAnswerChecked(true);
    
    if (isCorrect) {
      setQuizScore(prev => prev + 1);
      // Mark as learned
      const newLearned = new Set(learnedWordIds);
      newLearned.add(question.word.id);
      updateProgress(newLearned, null);
    } else {
      // Mark as review
      const newReview = new Set(reviewWordIds);
      newReview.add(question.word.id);
      updateProgress(null, newReview);
    }

    // Play word audio
    speakJapanese(question.word.kanji || question.word.reading);
  };

  // Next Quiz Question
  const handleNextQuestion = () => {
    if (currentQuestionIndex < quizQuestions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedOptionIndex(null);
      setIsAnswerChecked(false);
    } else {
      recordStudySession();
      setStudyMode('summary');
    }
  };

  // Finish study session and return home
  const finishSession = () => {
    setStudyMode(null);
    setActiveLesson(null);
    setCurrentTab('home');
  };

  // Filter lessons based on tag
  const [filterTag, setFilterTag] = useState('all');

  // Total words count & statistics calculation
  const totalWordsCount = db ? db.lessons.reduce((acc, l) => acc + l.words.length, 0) : 0;
  const learnedPercentage = totalWordsCount ? Math.round((learnedWordIds.size / totalWordsCount) * 100) : 0;

  // Search Results selector
  const getAllFilteredWords = () => {
    if (!db) return [];
    let allWords = [];
    db.lessons.forEach(l => {
      if (selectedUnitFilter === 'all' || l.lessonName === selectedUnitFilter) {
        l.words.forEach(w => {
          allWords.push({
            ...w,
            lessonName: l.lessonName
          });
        });
      }
    });

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return allWords.filter(w => 
        (w.kanji && w.kanji.toLowerCase().includes(q)) ||
        w.reading.toLowerCase().includes(q) ||
        (w.meaningEnglish && w.meaningEnglish.toLowerCase().includes(q)) ||
        (w.meaningVietnamese && w.meaningVietnamese.toLowerCase().includes(q))
      );
    }
    return allWords;
  };

  const filteredWords = getAllFilteredWords();

  // Reset all progress confirmation
  const handleResetProgress = () => {
    if (window.confirm(languageMode === 'vi' ? 'Bạn có chắc chắn muốn xoá toàn bộ tiến trình học?' : 'Are you sure you want to reset all learning progress?')) {
      updateProgress(new Set(), new Set());
      setStreak(1);
      setStudyStreakDates([]);
      localStorage.removeItem('kachika_streak');
      localStorage.removeItem('kachika_streak_dates');
    }
  };

  // Render Loader or Errors
  if (loading) {
    return (
      <div className="app-wrapper">
        <div className="app-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px', gap: '20px' }}>
          <div className="float-anim" style={{ fontSize: '3rem' }}>🎴</div>
          <div className="hero-title" style={{ fontSize: '1.25rem' }}>Đang tải dữ liệu học...</div>
          <div style={{ width: '100%', height: '4px', backgroundColor: 'rgba(139, 115, 85, 0.1)', borderRadius: '99px', overflow: 'hidden' }}>
            <div className="animate-pulse" style={{ width: '60%', height: '100%', backgroundColor: 'var(--primary-color)' }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-wrapper">
        <div className="app-container" style={{ padding: '30px', justifyContent: 'center', gap: '20px' }}>
          <div className="complete-icon" style={{ color: 'var(--error)' }}>⚠️</div>
          <h2 className="complete-title" style={{ fontSize: '1.4rem' }}>Không tìm thấy db.json</h2>
          <p className="hero-subtitle" style={{ fontSize: '0.9rem', textAlign: 'center' }}>
            Hãy sao chép tệp dữ liệu từ thư mục gốc của bạn vào thư mục <code>public/db.json</code> của dự án này để khởi chạy.
          </p>
          <div style={{ backgroundColor: 'rgba(208, 162, 162, 0.15)', padding: '16px', borderRadius: '12px', fontSize: '0.85rem', color: '#B35454' }}>
            <strong>Lỗi:</strong> {error}
          </div>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            Tải lại trang
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-wrapper">
      <div className="app-container">
        
        {/* HEADER */}
        {studyMode === null && (
          <header>
            <div className="logo" onClick={() => setCurrentTab('home')}>
              <div className="logo-icon">か</div>
              KaChiKa <span>J-Learn</span>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button 
                className="btn-lang" 
                onClick={toggleLanguage} 
                title={languageMode === 'vi' ? 'Đổi sang Tiếng Anh' : 'Switch to Vietnamese'}
              >
                <Languages size={16} />
                <span style={{ textTransform: 'uppercase' }}>{languageMode}</span>
              </button>
              
              <div className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.75rem', gap: '4px' }}>
                <Flame size={14} color="#E9B384" fill="#E9B384" />
                <span>{streak} ngày</span>
              </div>
            </div>
          </header>
        )}

        {/* STUDY SCREENS OUTSIDE TABS */}
        <main>
          {studyMode === 'flashcard' && activeLesson && (
            <div className="study-screen-fullscreen">
              <div className="study-header">
                <button className="btn-icon" onClick={finishSession}>
                  <ArrowLeft size={20} />
                </button>
                <div className="study-progress-container">
                  <div className="study-progress-meta">
                    <span>{activeLesson.lessonName}</span>
                    <span>{currentWordIndex + 1}/{activeLesson.words.length}</span>
                  </div>
                  <div className="progress-bar-container">
                    <div 
                      className="progress-bar-fill" 
                      style={{ width: `${((currentWordIndex + 1) / activeLesson.words.length) * 100}%` }}
                    ></div>
                  </div>
                </div>
                <button 
                  className="btn-icon" 
                  onClick={() => speakJapanese(activeLesson.words[currentWordIndex].kanji || activeLesson.words[currentWordIndex].reading)}
                >
                  <Volume2 size={20} />
                </button>
              </div>

              <div 
                className="card-container" 
                onMouseDown={handleDragStart}
                onMouseMove={handleDragMove}
                onMouseUp={handleDragEnd}
                onMouseLeave={handleDragEnd}
                onTouchStart={handleDragStart}
                onTouchMove={handleDragMove}
                onTouchEnd={handleDragEnd}
                onClick={handleCardClick}
                style={{ 
                  position: 'relative', 
                  userSelect: 'none',
                  touchAction: 'none'
                }}
              >
                {/* Drag Indicators */}
                {dragOffset > 25 && (
                  <div style={{
                    position: 'absolute',
                    top: '30px',
                    left: '30px',
                    border: '3px solid var(--success)',
                    color: 'var(--success)',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    fontWeight: '800',
                    fontSize: '1.25rem',
                    transform: 'rotate(-10deg)',
                    zIndex: 100,
                    pointerEvents: 'none',
                    backgroundColor: 'white',
                    boxShadow: 'var(--shadow-md)'
                  }}>
                    ĐÃ THUỘC
                  </div>
                )}
                {dragOffset < -25 && (
                  <div style={{
                    position: 'absolute',
                    top: '30px',
                    right: '30px',
                    border: '3px solid #B35454',
                    color: '#B35454',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    fontWeight: '800',
                    fontSize: '1.25rem',
                    transform: 'rotate(10deg)',
                    zIndex: 100,
                    pointerEvents: 'none',
                    backgroundColor: 'white',
                    boxShadow: 'var(--shadow-md)'
                  }}>
                    CHƯA THUỘC
                  </div>
                )}

                <div 
                  className={`flashcard ${isFlipped ? 'flipped' : ''}`}
                  style={{
                    transform: isDragging 
                      ? `translate3d(${dragOffset}px, 0, 0) rotate(${dragOffset * 0.04}deg) ${isFlipped ? 'rotateY(180deg)' : ''}`
                      : isFlipped ? 'rotateY(180deg)' : 'none',
                    transition: isDragging ? 'none' : 'transform 0.4s cubic-bezier(0.25, 0.8, 0.25, 1)',
                    cursor: isDragging ? 'grabbing' : 'grab'
                  }}
                >
                  {/* Front Face */}
                  <div className="card-face card-front">
                    <span className="card-unit">{activeLesson.lessonName}</span>
                    <div className="card-content-main">
                      <h2 className="kanji-display">{activeLesson.words[currentWordIndex].kanji || activeLesson.words[currentWordIndex].reading}</h2>
                    </div>
                    <span className="card-hint">
                      <Sparkles size={14} color="var(--border-color)" /> Chạm để lật thẻ • Vuốt để chọn
                    </span>
                  </div>

                  {/* Back Face */}
                  <div className="card-face card-back">
                    <span className="card-unit">{activeLesson.lessonName}</span>
                    <div className="card-content-main" style={{ gap: '16px' }}>
                      <span className="reading-display">{activeLesson.words[currentWordIndex].reading}</span>
                      <div className="meaning-section">
                        <p className="meaning-vn">
                          {languageMode === 'vi' 
                            ? activeLesson.words[currentWordIndex].meaningVietnamese 
                            : activeLesson.words[currentWordIndex].meaningEnglish}
                        </p>
                        {languageMode === 'vi' && activeLesson.words[currentWordIndex].meaningEnglish && (
                          <p className="meaning-en">{activeLesson.words[currentWordIndex].meaningEnglish}</p>
                        )}
                      </div>
                    </div>
                    <button 
                      className="audio-btn" 
                      onClick={(e) => {
                        e.stopPropagation();
                        speakJapanese(activeLesson.words[currentWordIndex].kanji || activeLesson.words[currentWordIndex].reading);
                      }}
                    >
                      <Volume1 size={18} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Prev / Next navigation row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '8px 4px 16px 4px' }}>
                <button 
                  className="btn btn-secondary" 
                  disabled={currentWordIndex === 0} 
                  onClick={handlePrevCard}
                  style={{ 
                    opacity: currentWordIndex === 0 ? 0.3 : 1, 
                    padding: '8px 16px', 
                    fontSize: '0.8rem',
                    flex: 1,
                    marginRight: '8px',
                    pointerEvents: currentWordIndex === 0 ? 'none' : 'auto'
                  }}
                >
                  <ChevronLeft size={16} /> Xem từ trước
                </button>
                <button 
                  className="btn btn-secondary" 
                  disabled={currentWordIndex === activeLesson.words.length - 1} 
                  onClick={handleNextCard}
                  style={{ 
                    opacity: currentWordIndex === activeLesson.words.length - 1 ? 0.3 : 1, 
                    padding: '8px 16px', 
                    fontSize: '0.8rem',
                    flex: 1,
                    marginLeft: '8px',
                    pointerEvents: currentWordIndex === activeLesson.words.length - 1 ? 'none' : 'auto'
                  }}
                >
                  Từ tiếp theo <ChevronRight size={16} />
                </button>
              </div>

              {isFlipped && (
                <div className="study-controls">
                  <button className="btn btn-again" onClick={() => handleCardGrade(false)}>
                    <X size={16} /> Chưa thuộc
                  </button>
                  <button className="btn btn-good" onClick={() => handleCardGrade(true)}>
                    <Check size={16} /> Đã thuộc
                  </button>
                </div>
              )}
            </div>
          )}

          {studyMode === 'quiz' && quizQuestions.length > 0 && (
            <div className="study-screen-fullscreen">
              <div className="study-header">
                <button className="btn-icon" onClick={finishSession}>
                  <ArrowLeft size={20} />
                </button>
                <div className="study-progress-container">
                  <div className="study-progress-meta">
                    <span>Trắc nghiệm • {activeLesson.lessonName}</span>
                    <span>{currentQuestionIndex + 1}/{quizQuestions.length}</span>
                  </div>
                  <div className="progress-bar-container">
                    <div 
                      className="progress-bar-fill" 
                      style={{ width: `${((currentQuestionIndex + 1) / quizQuestions.length) * 100}%` }}
                    ></div>
                  </div>
                </div>
                <div className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                  Điểm: {quizScore}
                </div>
              </div>

              <div className="quiz-question-card">
                <span className="quiz-q-type">
                  {quizQuestions[currentQuestionIndex].type === 0 && 'Tìm ý nghĩa đúng'}
                  {quizQuestions[currentQuestionIndex].type === 1 && 'Tìm cách đọc đúng (Hiragana)'}
                  {quizQuestions[currentQuestionIndex].type === 2 && 'Tìm Kanji đúng cho nghĩa này'}
                </span>
                <h2 className="quiz-q-word">
                  {quizQuestions[currentQuestionIndex].questionText.includes('"') 
                    ? quizQuestions[currentQuestionIndex].questionText.split('"')[1] 
                    : quizQuestions[currentQuestionIndex].word.kanji || quizQuestions[currentQuestionIndex].word.reading}
                </h2>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  {quizQuestions[currentQuestionIndex].questionText}
                </p>
              </div>

              <div className="quiz-options-container">
                {quizQuestions[currentQuestionIndex].options.map((option, idx) => {
                  const isSelected = selectedOptionIndex === idx;
                  const isCorrectAnswer = option === quizQuestions[currentQuestionIndex].correctAnswer;
                  
                  let optionClass = '';
                  if (isAnswerChecked) {
                    if (isCorrectAnswer) optionClass = 'correct';
                    else if (isSelected) optionClass = 'incorrect';
                  } else if (isSelected) {
                    optionClass = 'active-selected'; // Handled inline styled or via border
                  }

                  return (
                    <button 
                      key={idx} 
                      className={`quiz-option ${optionClass}`}
                      onClick={() => handleSelectOption(idx)}
                      style={{
                        borderColor: isSelected && !isAnswerChecked ? 'var(--primary-color)' : '',
                        backgroundColor: isSelected && !isAnswerChecked ? 'rgba(139, 115, 85, 0.05)' : ''
                      }}
                    >
                      <span>{option}</span>
                      {isAnswerChecked && isCorrectAnswer && (
                        <div className="quiz-option-status" style={{ backgroundColor: 'var(--success)', color: 'white' }}>
                          <Check size={12} />
                        </div>
                      )}
                      {isAnswerChecked && isSelected && !isCorrectAnswer && (
                        <div className="quiz-option-status" style={{ backgroundColor: 'var(--error)', color: 'white' }}>
                          <X size={12} />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              <div style={{ marginTop: '20px' }}>
                {!isAnswerChecked ? (
                  <button 
                    className="btn btn-primary" 
                    style={{ width: '100%', padding: '14px' }}
                    disabled={selectedOptionIndex === null}
                    onClick={handleCheckAnswer}
                  >
                    Kiểm tra đáp án
                  </button>
                ) : (
                  <button 
                    className="btn btn-primary" 
                    style={{ width: '100%', padding: '14px', backgroundColor: 'var(--success)' }}
                    onClick={handleNextQuestion}
                  >
                    {currentQuestionIndex < quizQuestions.length - 1 ? 'Câu tiếp theo' : 'Hoàn thành trắc nghiệm'}
                  </button>
                )}
              </div>
            </div>
          )}

          {studyMode === 'summary' && activeLesson && (
            <div className="study-screen-fullscreen" style={{ justifyContent: 'center', alignItems: 'center' }}>
              <div className="complete-screen" style={{ border: 'none', boxShadow: 'none', margin: '0', width: '100%' }}>
                <span className="complete-icon">🎉</span>
                <h2 className="complete-title">Tuyệt vời!</h2>
                <p className="complete-message" style={{ margin: '0 auto 12px auto' }}>
                  Bạn đã hoàn thành phiên học <strong>{activeLesson.lessonName}</strong>. 
                  Keep it up!
                </p>
                
                {quizQuestions.length > 0 ? (
                  <div style={{ margin: '10px 0', textAlign: 'center' }}>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Kết quả Trắc nghiệm</p>
                    <p style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--success)' }}>
                      {quizScore} / {quizQuestions.length}
                    </p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Độ chính xác: {Math.round((quizScore / quizQuestions.length) * 100)}%
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', margin: '10px 0' }}>
                    <div className="stat-item" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 20px' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Số từ đã thuộc</span>
                      <span style={{ fontWeight: '700', color: 'var(--success)' }}>+{sessionResults.known.length}</span>
                    </div>
                    <div className="stat-item" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 20px' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Số từ cần ôn lại</span>
                      <span style={{ fontWeight: '700', color: 'var(--error)' }}>+{sessionResults.review.length}</span>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', marginTop: '10px' }}>
                  <button className="btn btn-primary" onClick={finishSession}>
                    Quay lại Trang chủ
                  </button>
                  {quizQuestions.length > 0 ? (
                    <button className="btn btn-secondary" onClick={() => startQuiz(activeLesson)}>
                      Thử lại
                    </button>
                  ) : (
                    <button className="btn btn-secondary" onClick={() => startFlashcards(activeLesson)}>
                      Học lại thẻ
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB PAGES */}
          {studyMode === null && currentTab === 'home' && (
            <>
              {/* STUDY TARGET HERO */}
              <div className="hero-card">
                <div className="hero-glow"></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Award size={22} color="var(--primary-color)" />
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                    Mục tiêu hàng ngày
                  </span>
                </div>
                <h2 className="hero-title">Đã thuộc {learnedPercentage}% từ vựng</h2>
                <p className="hero-subtitle">
                  Học từ mới qua flashcards chất lượng cao, ôn tập thông minh bằng trắc nghiệm để ghi nhớ sâu.
                </p>
                <div className="hero-stats">
                  <div className="stat-item">
                    <div className="stat-val">{learnedWordIds.size}</div>
                    <div className="stat-label">Đã thuộc</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-val">{reviewWordIds.size}</div>
                    <div className="stat-label">Cần ôn</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-val">{totalWordsCount}</div>
                    <div className="stat-label">Tổng từ</div>
                  </div>
                </div>
              </div>

              {/* TABS FOR TAGS */}
              <div className="tab-container">
                <button 
                  className={`tab-button ${filterTag === 'all' ? 'active' : ''}`}
                  onClick={() => setFilterTag('all')}
                >
                  Tất cả ({db.lessons.length})
                </button>
                <button 
                  className={`tab-button ${filterTag === 'unit' ? 'active' : ''}`}
                  onClick={() => setFilterTag('unit')}
                >
                  Units ({db.lessons.filter(l => l.lessonName.toLowerCase().includes('unit')).length})
                </button>
                <button 
                  className={`tab-button ${filterTag === 'matome' ? 'active' : ''}`}
                  onClick={() => setFilterTag('matome')}
                >
                  Ôn tập (Matome) ({db.lessons.filter(l => l.lessonName.toLowerCase().includes('matome')).length})
                </button>
              </div>

              {/* LESSONS LIST */}
              <div className="lessons-grid">
                {db.lessons
                  .filter(l => {
                    if (filterTag === 'unit') return l.lessonName.toLowerCase().includes('unit');
                    if (filterTag === 'matome') return l.lessonName.toLowerCase().includes('matome');
                    return true;
                  })
                  .map((lesson, idx) => {
                    const isMatome = lesson.lessonName.toLowerCase().includes('matome');
                    // Calculate words in lesson
                    const wordsCount = lesson.words.length;
                    // Calculate progress in lesson
                    const lessonLearnedCount = lesson.words.filter(w => learnedWordIds.has(w.id)).length;
                    const progressPercentage = wordsCount ? Math.round((lessonLearnedCount / wordsCount) * 100) : 0;

                    return (
                      <div key={idx} className="lesson-card">
                        <div className="lesson-header">
                          <h3 className="lesson-title">{lesson.lessonName}</h3>
                          <span className={`lesson-tag ${isMatome ? 'matome' : ''}`}>
                            {isMatome ? 'Tổng ôn' : 'Từ vựng'}
                          </span>
                        </div>
                        
                        <div className="lesson-body">
                          <div className="lesson-info">
                            <span className="lesson-words-count">{wordsCount} từ vựng</span>
                            {lessonLearnedCount > 0 && (
                              <span className="lesson-progress-text">
                                Đã thuộc {lessonLearnedCount}/{wordsCount} ({progressPercentage}%)
                              </span>
                            )}
                          </div>
                          
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button 
                              className="btn btn-secondary" 
                              onClick={() => startQuiz(lesson)}
                              style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                            >
                              Trắc nghiệm
                            </button>
                            <button 
                              className="btn btn-primary" 
                              onClick={() => startFlashcards(lesson)}
                              style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                            >
                              Học Thẻ
                            </button>
                          </div>
                        </div>

                        {lessonLearnedCount > 0 && (
                          <div className="progress-bar-container">
                            <div className="progress-bar-fill" style={{ width: `${progressPercentage}%` }}></div>
                          </div>
                        )}
                      </div>
                    );
                  })
                }
              </div>
            </>
          )}

          {studyMode === null && currentTab === 'quiz' && (
            <>
              <div className="hero-card" style={{ marginBottom: '20px' }}>
                <h2 className="hero-title">Luyện tập trắc nghiệm</h2>
                <p className="hero-subtitle">
                  Chọn một bài học để bắt đầu tạo các câu hỏi trắc nghiệm ngẫu nhiên từ Kanji, Ý nghĩa và Cách đọc Hiragana.
                </p>
              </div>

              <div className="lessons-grid">
                {db.lessons.map((lesson, idx) => {
                  const isMatome = lesson.lessonName.toLowerCase().includes('matome');
                  return (
                    <div 
                      key={idx} 
                      className="word-row" 
                      style={{ padding: '16px', cursor: 'pointer' }}
                      onClick={() => startQuiz(lesson)}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: '700', color: 'var(--primary-color)' }}>{lesson.lessonName}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{lesson.words.length} từ vựng</span>
                      </div>
                      <ChevronRight size={18} color="var(--primary-color)" />
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {studyMode === null && currentTab === 'search' && (
            <>
              <div className="search-container">
                <div className="search-icon-wrapper">
                  <Search size={18} />
                </div>
                <input 
                  type="text" 
                  className="search-input"
                  placeholder="Tìm Kanji, cách đọc, ý nghĩa..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Tìm thấy {filteredWords.length} từ
                </span>
                
                <select 
                  value={selectedUnitFilter}
                  onChange={(e) => setSelectedUnitFilter(e.target.value)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '8px',
                    borderColor: 'var(--border-light)',
                    fontSize: '0.8rem',
                    fontFamily: 'var(--font-body)',
                    color: 'var(--text-muted)'
                  }}
                >
                  <option value="all">Tất cả bài học</option>
                  {db.lessons.map((l, idx) => (
                    <option key={idx} value={l.lessonName}>{l.lessonName}</option>
                  ))}
                </select>
              </div>

              <div className="word-list">
                {filteredWords.slice(0, 100).map((word, idx) => {
                  const isWordLearned = learnedWordIds.has(word.id);
                  const isWordInReview = reviewWordIds.has(word.id);
                  
                  return (
                    <div key={idx} className="word-row">
                      <div className="word-row-main">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="word-row-kanji">{word.kanji || word.reading}</span>
                          {word.kanji && <span className="word-row-reading">({word.reading})</span>}
                        </div>
                        <span className="word-row-meaning">
                          {languageMode === 'vi' ? word.meaningVietnamese : word.meaningEnglish}
                        </span>
                      </div>

                      <div className="word-row-side">
                        <span className="word-row-lesson">{word.lessonName}</span>
                        <button 
                          className="btn-icon" 
                          style={{ width: '32px', height: '32px' }}
                          onClick={() => speakJapanese(word.kanji || word.reading)}
                        >
                          <Volume1 size={14} />
                        </button>
                        {isWordLearned && (
                          <CheckCircle2 size={16} color="var(--success)" fill="var(--success-light)" />
                        )}
                        {isWordInReview && (
                          <RotateCcw size={16} color="var(--border-color)" />
                        )}
                      </div>
                    </div>
                  );
                })}
                {filteredWords.length > 100 && (
                  <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', padding: '10px 0' }}>
                    Hiển thị 100 từ đầu tiên... Vui lòng thu hẹp phạm vi tìm kiếm.
                  </p>
                )}
              </div>
            </>
          )}

          {studyMode === null && currentTab === 'stats' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="hero-card" style={{ marginBottom: '0' }}>
                <h2 className="hero-title">Thống kê học tập</h2>
                <p className="hero-subtitle">Thông tin chi tiết về tiến độ học từ vựng tiếng Nhật của bạn.</p>
              </div>

              <div className="hero-stats" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div className="stat-item" style={{ padding: '16px 12px' }}>
                  <Flame size={28} color="#E9B384" fill="#E9B384" style={{ margin: '0 auto 6px' }} />
                  <div className="stat-val">{streak} ngày</div>
                  <div className="stat-label">Chuỗi học tập</div>
                </div>
                <div className="stat-item" style={{ padding: '16px 12px' }}>
                  <CheckCircle2 size={28} color="var(--success)" style={{ margin: '0 auto 6px' }} />
                  <div className="stat-val">{learnedPercentage}%</div>
                  <div className="stat-label">Hoàn thành</div>
                </div>
              </div>

              <div className="lesson-card" style={{ cursor: 'default' }}>
                <h3 className="lesson-title" style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Layers size={18} /> Phân bố từ vựng
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Đã thuộc (Thẻ xanh)</span>
                    <span style={{ fontWeight: '700', color: 'var(--success)' }}>{learnedWordIds.size} từ</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Cần học lại (Thẻ đỏ)</span>
                    <span style={{ fontWeight: '700', color: 'var(--error)' }}>{reviewWordIds.size} từ</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Chưa học</span>
                    <span style={{ fontWeight: '700' }}>
                      {totalWordsCount - learnedWordIds.size - reviewWordIds.size} từ
                    </span>
                  </div>
                </div>
              </div>

              <div className="lesson-card" style={{ cursor: 'default' }}>
                <h3 className="lesson-title" style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={18} /> Lịch sử học
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Bạn đã tích cực học tập vào các ngày sau:
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
                  {studyStreakDates.length === 0 ? (
                    <span style={{ fontSize: '0.8rem', fontStyle: 'italic', color: 'var(--text-muted)' }}>
                      Chưa có ngày ghi nhận. Hãy hoàn thành 1 bài học thẻ hoặc trắc nghiệm!
                    </span>
                  ) : (
                    studyStreakDates.map((date, idx) => (
                      <span 
                        key={idx} 
                        style={{
                          fontSize: '0.75rem',
                          background: 'white',
                          border: '1px solid var(--border-light)',
                          padding: '4px 8px',
                          borderRadius: '8px',
                          fontWeight: '600',
                          color: 'var(--primary-color)'
                        }}
                      >
                        {date.split(' ').slice(1, 3).join(' ')} {/* display e.g. "Jul 22" */}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="lesson-card" style={{ cursor: 'default', border: '1px solid var(--border-color)', backgroundColor: 'rgba(233, 179, 132, 0.05)' }}>
                <h3 className="lesson-title" style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--primary-color)' }}>
                  <BookMarked size={18} /> Cài đặt ứng dụng di động (PWA)
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Bạn có thể tải trang web này về điện thoại để dùng offline và toàn màn hình như một ứng dụng native:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px', fontSize: '0.8rem' }}>
                  <div style={{ padding: '8px 12px', background: 'white', borderRadius: '8px', borderLeft: '3px solid #8B7355', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <strong>Trên iPhone/iPad (Safari):</strong>
                    <p style={{ color: 'var(--text-muted)', marginTop: '2px' }}>Nhấn nút <strong>Chia sẻ (Share)</strong> ➜ Chọn <strong>"Thêm vào MH chính" (Add to Home Screen)</strong>.</p>
                  </div>
                  <div style={{ padding: '8px 12px', background: 'white', borderRadius: '8px', borderLeft: '3px solid #8B7355', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <strong>Trên Android (Chrome/Firefox):</strong>
                    <p style={{ color: 'var(--text-muted)', marginTop: '2px' }}>Nhấn biểu tượng <strong>3 chấm</strong> ➜ Chọn <strong>"Cài đặt ứng dụng"</strong> hoặc <strong>"Thêm vào MH chính"</strong>.</p>
                  </div>
                </div>
              </div>


              <button 
                className="btn btn-secondary" 
                onClick={handleResetProgress}
                style={{ 
                  marginTop: '10px', 
                  color: '#B35454', 
                  borderColor: 'rgba(208, 162, 162, 0.3)',
                  backgroundColor: 'rgba(208, 162, 162, 0.05)'
                }}
              >
                Xoá toàn bộ dữ liệu tiến trình
              </button>
            </div>
          )}
        </main>

        {/* BOTTOM NAVIGATION */}
        {studyMode === null && (
          <nav className="bottom-nav">
            <button 
              className={`nav-item ${currentTab === 'home' ? 'active' : ''}`}
              onClick={() => setCurrentTab('home')}
            >
              <BookOpen />
              <span>Học tập</span>
            </button>
            <button 
              className={`nav-item ${currentTab === 'quiz' ? 'active' : ''}`}
              onClick={() => setCurrentTab('quiz')}
            >
              <HelpCircle />
              <span>Trắc nghiệm</span>
            </button>
            <button 
              className={`nav-item ${currentTab === 'search' ? 'active' : ''}`}
              onClick={() => setCurrentTab('search')}
            >
              <Search />
              <span>Từ điển</span>
            </button>
            <button 
              className={`nav-item ${currentTab === 'stats' ? 'active' : ''}`}
              onClick={() => setCurrentTab('stats')}
            >
              <BarChart2 />
              <span>Thống kê</span>
            </button>
          </nav>
        )}

      </div>
    </div>
  );
}
