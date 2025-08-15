# myIQlabs - Professional Cognitive Assessment Platform

## Overview  
myIQlabs (myIQlabs.com) is a comprehensive full-stack WAIS-IV-style cognitive assessment system. Its main purpose is to provide professional-grade clinical analysis using AI-powered question generation. Key capabilities include generating culturally sensitive questions across 13 cognitive subtests, offering detailed IQ analysis, learning style inference, career mapping, clinical pattern recognition, and personalized cognitive development recommendations. The system aims to match the analytical depth of professional psychological assessments with cross-domain synthesis, behavioral pattern detection, and diagnostic insights.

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
The system implements 13 WAIS-IV subtests across Verbal Comprehension, Perceptual Reasoning, Working Memory, and Processing Speed domains, including: Vocabulary, Similarities, Comprehension, Logic Sequences, Pattern Completion, Visual Puzzles, Matrix Reasoning, Figure Weights, Arithmetic, Digit Span, Letter-Number Sequencing, Symbol Search, and Coding.

### Enhanced AI-Powered Assessment
The system incorporates an enhanced 0-4 point scoring rubric, context-aware question generation across 10 subtests and processing speed tasks, advanced natural language evaluation for response scoring, and comprehensive clinical interpretation including learning style inference and career mapping. It features bias-aware evaluation considering cultural and educational backgrounds, multiple test configurations (Very Short, Short-Form, Full, Clinical), and personalized cognitive development recommendations.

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