# The Animus Project - Professional Cognitive Assessment Platform

## Overview  
The Animus Project is a comprehensive full-stack professional cognitive assessment system. Its main purpose is to provide professional-grade clinical analysis using AI-powered question generation. Key capabilities include generating culturally sensitive questions across 18 advanced cognitive subtests (expanded beyond traditional frameworks), offering detailed IQ analysis, learning style inference, career mapping, clinical pattern recognition, and personalized cognitive development recommendations. The system features user authentication with progress tracking, comprehensive intake forms with lifestyle/workstyle questions, mobile-responsive design, and personalized recommendations. The platform aims to match the analytical depth of professional psychological assessments with cross-domain synthesis, behavioral pattern detection, and diagnostic insights.

## Recent Major Updates (January 2025)
- **Complete Rebrand to "The Animus Project"**: Updated all branding, UI text, and platform references throughout the application
- **Multi-Step Intake Wizard**: Replaced single long form with animated 3-step wizard featuring conditional logic and progressive validation
- **Age-Based Test Variants**: Implemented WISC-V style testing for ages 6-15 and adult WAIS-V variants for 16+, with automatic age-appropriate question routing
- **OAuth Integration**: Added Google and Facebook social login options alongside existing authentication
- **Child-Appropriate Assessment**: Developed complete child testing framework with age-specific subtests, scoring norms, and question generation
- **Enhanced Question Generation**: Updated OpenAI service to generate developmentally appropriate questions for children vs adults
- **Conditional UI Logic**: Intake wizard hides irrelevant sections (career questions for minors, simplified education options for children)
- **Complete User Authentication System**: Added login/registration with guest access, 30-day testing limits for registered users, progress tracking
- **Comprehensive Intake Form Enhancement**: Added occupation, learning history, workstyle preferences, lifestyle factors (sleep, exercise, diet, medications)
- **Expanded Subtest Battery**: Added 5 new advanced cognitive subtests (Sustained Attention, Decision Making, Auditory Discrimination, Cognitive Flexibility, Emotional Regulation)
- **Mobile-Responsive Design**: Enhanced UI with professional header, user management dropdown, account status indicators
- **Database Integration**: Full PostgreSQL implementation with user accounts, session tracking, enhanced participant information storage
- **Session Management**: Express session-based authentication with memory store, secure user state management
- **Question Count Accuracy Fix**: Resolved critical bug where delivered question count didn't match selected test length by updating configurations and progress calculations

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend is built with **React 18** and **TypeScript**, using **Wouter** for routing and **TanStack Query** for server state. **Tailwind CSS** with **shadcn/ui** provides a modern and accessible UI, while **React Hook Form** with **Zod** handles form validation. **Vite** is used as the build tool.

### Backend Architecture
The backend is an **Express.js** server written in **TypeScript**, featuring a **RESTful API** design for assessment endpoints. It uses session-based assessment management with unique session IDs and integrates with the **OpenAI API** for question generation and scoring. An in-memory storage with a database abstraction layer is used for easy migration to persistent storage.

### Data Storage Solutions
The system utilizes a **PostgreSQL database** for persistent data storage, managed with **Drizzle ORM** for type-safe operations. A `IStorage` interface ensures a clean separation of concerns. The database schema includes user management, assessment sessions, question tracking, responses with AI analysis, and scoring/completion status.

### Key Components
The assessment flow involves an **Intake Form**, a dynamic **Test Interface** with OpenAI-generated questions, and a **Results Display** providing comprehensive scoring and clinical interpretation.
The system implements 18 advanced cognitive subtests across expanded domains including Verbal Comprehension, Perceptual Reasoning, Working Memory, Processing Speed, Attention & Vigilance, Executive Function, Auditory Processing, and Social Cognition. Subtests include: Vocabulary, Similarities, Comprehension, Logic Sequences, Pattern Completion, Visual Puzzles, Matrix Reasoning, Figure Weights, Arithmetic, Digit Span, Letter-Number Sequencing, Symbol Search, Coding, Sustained Attention, Decision Making, Auditory Discrimination, Cognitive Flexibility, and Emotional Regulation.

### Enhanced AI-Powered Assessment
The system incorporates an enhanced 0-4 point scoring rubric, context-aware question generation across 18 advanced cognitive subtests including processing speed tasks, advanced natural language evaluation for response scoring, and comprehensive clinical interpretation including learning style inference and career mapping. It features bias-aware evaluation considering cultural and educational backgrounds, multiple test configurations (Very Short, Short-Form, Extended, Full, Clinical), personalized cognitive development recommendations, and lifestyle optimization advice based on comprehensive intake data.

### UI Components
Key UI components include a real-time **Timer Component**, visual **Progress Tracking**, **Responsive Design**, and **Accessibility Features** (ARIA labels, keyboard navigation).

### Data Flow
The data flow involves: session creation from intake form, OpenAI generating questions based on subtest/difficulty, collecting user responses with timing, AI scoring responses, adaptive testing adjusting question difficulty, and final results generation for comprehensive IQ and domain scores.

## External Dependencies

### Core Dependencies
- **OpenAI API**: For AI-powered question generation and response evaluation.
- **Drizzle ORM**: For database schema management and queries.
- **React Ecosystem**: Core frontend libraries and frameworks.
- **Express.js**: Backend server framework.
- **@neondatabase/serverless**: Configured for database connectivity (though Drizzle is the ORM).

### UI/UX Dependencies
- **Radix UI**: Accessible component primitives.
- **Tailwind CSS**: Utility-first styling framework.
- **Lucide React**: Icon library.
- **Date-fns**: Date manipulation utilities.