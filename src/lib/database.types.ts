
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "assignment_files": {
                  Row: {
                    "assignment_id": string,"created_at": string,"file_name": string,"id": string,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"created_at"?: string,"file_name": string,"id"?: string,"storage_path": string
                  }
                  Update: {
                    "assignment_id"?: string,"created_at"?: string,"file_name"?: string,"id"?: string,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assignment_files_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignments"
      referencedColumns: ["id"]
    }
                  ]
                },"assignment_questions": {
                  Row: {
                    "assignment_id": string,"correct_answer": Json | null,"id": string,"options": Json | null,"points": number,"position": number,"prompt": string,"type": Database["public"]['Enums']["question_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"correct_answer"?: Json | null,"id"?: string,"options"?: Json | null,"points"?: number,"position": number,"prompt": string,"type": Database["public"]['Enums']["question_type"]
                  }
                  Update: {
                    "assignment_id"?: string,"correct_answer"?: Json | null,"id"?: string,"options"?: Json | null,"points"?: number,"position"?: number,"prompt"?: string,"type"?: Database["public"]['Enums']["question_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "assignment_questions_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignments"
      referencedColumns: ["id"]
    }
                  ]
                },"assignments": {
                  Row: {
                    "allow_files": boolean,"allow_late": boolean,"class_id": string,"created_at": string,"due_at": string | null,"id": string,"instructions": string,"lesson_id": string | null,"max_score": number,"published_at": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allow_files"?: boolean,"allow_late"?: boolean,"class_id": string,"created_at"?: string,"due_at"?: string | null,"id"?: string,"instructions": string,"lesson_id"?: string | null,"max_score"?: number,"published_at"?: string | null,"title": string
                  }
                  Update: {
                    "allow_files"?: boolean,"allow_late"?: boolean,"class_id"?: string,"created_at"?: string,"due_at"?: string | null,"id"?: string,"instructions"?: string,"lesson_id"?: string | null,"max_score"?: number,"published_at"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assignments_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "my_classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "my_lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"attendance": {
                  Row: {
                    "lesson_id": string,"marked_at": string,"status": Database["public"]['Enums']["attendance_status"],"student_id": string,"student_package_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "lesson_id": string,"marked_at"?: string,"status": Database["public"]['Enums']["attendance_status"],"student_id": string,"student_package_id"?: string | null
                  }
                  Update: {
                    "lesson_id"?: string,"marked_at"?: string,"status"?: Database["public"]['Enums']["attendance_status"],"student_id"?: string,"student_package_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "my_lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_student_package_id_fkey"
      columns: ["student_package_id"]
isOneToOne: false
      referencedRelation: "my_packages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_student_package_id_fkey"
      columns: ["student_package_id"]
isOneToOne: false
      referencedRelation: "student_packages"
      referencedColumns: ["id"]
    }
                  ]
                },"class_members": {
                  Row: {
                    "class_id": string,"joined_at": string,"left_at": string | null,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "class_id": string,"joined_at"?: string,"left_at"?: string | null,"student_id": string
                  }
                  Update: {
                    "class_id"?: string,"joined_at"?: string,"left_at"?: string | null,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "class_members_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_members_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "my_classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_members_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"classes": {
                  Row: {
                    "created_at": string,"description": string | null,"format": Database["public"]['Enums']["class_format"],"id": string,"is_archived": boolean,"level": Database["public"]['Enums']["cefr_level"] | null,"meeting_url": string | null,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"format": Database["public"]['Enums']["class_format"],"id"?: string,"is_archived"?: boolean,"level"?: Database["public"]['Enums']["cefr_level"] | null,"meeting_url"?: string | null,"name": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"format"?: Database["public"]['Enums']["class_format"],"id"?: string,"is_archived"?: boolean,"level"?: Database["public"]['Enums']["cefr_level"] | null,"meeting_url"?: string | null,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"email_log": {
                  Row: {
                    "dedupe_key": string | null,"id": string,"locale": Database["public"]['Enums']["app_locale"],"profile_id": string | null,"provider_id": string | null,"ref_id": string | null,"ref_table": string | null,"sent_at": string,"template": string,"to_email": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dedupe_key"?: string | null,"id"?: string,"locale": Database["public"]['Enums']["app_locale"],"profile_id"?: string | null,"provider_id"?: string | null,"ref_id"?: string | null,"ref_table"?: string | null,"sent_at"?: string,"template": string,"to_email": string
                  }
                  Update: {
                    "dedupe_key"?: string | null,"id"?: string,"locale"?: Database["public"]['Enums']["app_locale"],"profile_id"?: string | null,"provider_id"?: string | null,"ref_id"?: string | null,"ref_table"?: string | null,"sent_at"?: string,"template"?: string,"to_email"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "email_log_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"leads": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string,"interested_package_id": string | null,"locale": Database["public"]['Enums']["app_locale"],"message": string | null,"phone": string | null,"source": Database["public"]['Enums']["lead_source"],"status": Database["public"]['Enums']["lead_status"],"student_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name": string,"id"?: string,"interested_package_id"?: string | null,"locale": Database["public"]['Enums']["app_locale"],"message"?: string | null,"phone"?: string | null,"source": Database["public"]['Enums']["lead_source"],"status"?: Database["public"]['Enums']["lead_status"],"student_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"interested_package_id"?: string | null,"locale"?: Database["public"]['Enums']["app_locale"],"message"?: string | null,"phone"?: string | null,"source"?: Database["public"]['Enums']["lead_source"],"status"?: Database["public"]['Enums']["lead_status"],"student_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "leads_interested_package_id_fkey"
      columns: ["interested_package_id"]
isOneToOne: false
      referencedRelation: "packages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leads_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"lessons": {
                  Row: {
                    "class_id": string,"created_at": string,"duration_min": number,"id": string,"starts_at": string,"status": Database["public"]['Enums']["lesson_status"],"teacher_notes": string | null,"topic": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "class_id": string,"created_at"?: string,"duration_min"?: number,"id"?: string,"starts_at": string,"status"?: Database["public"]['Enums']["lesson_status"],"teacher_notes"?: string | null,"topic"?: string | null
                  }
                  Update: {
                    "class_id"?: string,"created_at"?: string,"duration_min"?: number,"id"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["lesson_status"],"teacher_notes"?: string | null,"topic"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "lessons_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lessons_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "my_classes"
      referencedColumns: ["id"]
    }
                  ]
                },"level_history": {
                  Row: {
                    "created_at": string,"id": number,"level": Database["public"]['Enums']["cefr_level"],"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"level": Database["public"]['Enums']["cefr_level"],"student_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"level"?: Database["public"]['Enums']["cefr_level"],"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "level_history_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"packages": {
                  Row: {
                    "created_at": string,"currency": string,"description": NonNullable<Json>,"features": NonNullable<Json>,"format": Database["public"]['Enums']["class_format"],"id": string,"is_popular": boolean,"is_published": boolean,"lesson_count": number,"lesson_minutes": number,"price_amount": number,"slug": string,"sort_order": number,"title": NonNullable<Json>,"valid_days": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"description": NonNullable<Json>,"features"?: NonNullable<Json>,"format": Database["public"]['Enums']["class_format"],"id"?: string,"is_popular"?: boolean,"is_published"?: boolean,"lesson_count": number,"lesson_minutes"?: number,"price_amount": number,"slug": string,"sort_order"?: number,"title": NonNullable<Json>,"valid_days"?: number
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"description"?: NonNullable<Json>,"features"?: NonNullable<Json>,"format"?: Database["public"]['Enums']["class_format"],"id"?: string,"is_popular"?: boolean,"is_published"?: boolean,"lesson_count"?: number,"lesson_minutes"?: number,"price_amount"?: number,"slug"?: string,"sort_order"?: number,"title"?: NonNullable<Json>,"valid_days"?: number
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string,"is_active": boolean,"level": Database["public"]['Enums']["cefr_level"] | null,"locale": Database["public"]['Enums']["app_locale"],"notes": string | null,"phone": string | null,"role": Database["public"]['Enums']["user_role"],"timezone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name": string,"id": string,"is_active"?: boolean,"level"?: Database["public"]['Enums']["cefr_level"] | null,"locale"?: Database["public"]['Enums']["app_locale"],"notes"?: string | null,"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"timezone"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"is_active"?: boolean,"level"?: Database["public"]['Enums']["cefr_level"] | null,"locale"?: Database["public"]['Enums']["app_locale"],"notes"?: string | null,"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"timezone"?: string
                  }
                  Relationships: [
                    
                  ]
                },"student_packages": {
                  Row: {
                    "created_at": string,"expires_at": string,"id": string,"lessons_total": number,"lessons_used": number,"note": string | null,"package_id": string,"source": Database["public"]['Enums']["package_source"],"starts_at": string,"status": Database["public"]['Enums']["package_status"],"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"expires_at": string,"id"?: string,"lessons_total": number,"lessons_used"?: number,"note"?: string | null,"package_id": string,"source"?: Database["public"]['Enums']["package_source"],"starts_at"?: string,"status"?: Database["public"]['Enums']["package_status"],"student_id": string
                  }
                  Update: {
                    "created_at"?: string,"expires_at"?: string,"id"?: string,"lessons_total"?: number,"lessons_used"?: number,"note"?: string | null,"package_id"?: string,"source"?: Database["public"]['Enums']["package_source"],"starts_at"?: string,"status"?: Database["public"]['Enums']["package_status"],"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "student_packages_package_id_fkey"
      columns: ["package_id"]
isOneToOne: false
      referencedRelation: "packages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_packages_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"submission_answers": {
                  Row: {
                    "answer": NonNullable<Json>,"is_correct": boolean | null,"points_awarded": number | null,"question_id": string,"submission_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer": NonNullable<Json>,"is_correct"?: boolean | null,"points_awarded"?: number | null,"question_id": string,"submission_id": string
                  }
                  Update: {
                    "answer"?: NonNullable<Json>,"is_correct"?: boolean | null,"points_awarded"?: number | null,"question_id"?: string,"submission_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submission_answers_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "assignment_questions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submission_answers_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "my_homework_questions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submission_answers_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "my_homework"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submission_answers_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "my_homework_files"
      referencedColumns: ["submission_id"]
    },{
      foreignKeyName: "submission_answers_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "my_homework_questions"
      referencedColumns: ["submission_id"]
    },{
      foreignKeyName: "submission_answers_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "submissions"
      referencedColumns: ["id"]
    }
                  ]
                },"submission_files": {
                  Row: {
                    "attempt": number,"created_at": string,"file_name": string,"id": string,"storage_path": string,"submission_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt": number,"created_at"?: string,"file_name": string,"id"?: string,"storage_path": string,"submission_id": string
                  }
                  Update: {
                    "attempt"?: number,"created_at"?: string,"file_name"?: string,"id"?: string,"storage_path"?: string,"submission_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submission_files_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "my_homework"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submission_files_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "my_homework_files"
      referencedColumns: ["submission_id"]
    },{
      foreignKeyName: "submission_files_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "my_homework_questions"
      referencedColumns: ["submission_id"]
    },{
      foreignKeyName: "submission_files_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "submissions"
      referencedColumns: ["id"]
    }
                  ]
                },"submissions": {
                  Row: {
                    "assignment_id": string,"attempt": number,"auto_score": number | null,"feedback": string | null,"graded_at": string | null,"id": string,"is_late": boolean,"score": number | null,"status": Database["public"]['Enums']["submission_status"],"student_id": string,"submitted_at": string | null,"text_answer": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"attempt"?: number,"auto_score"?: number | null,"feedback"?: string | null,"graded_at"?: string | null,"id"?: string,"is_late"?: boolean,"score"?: number | null,"status"?: Database["public"]['Enums']["submission_status"],"student_id": string,"submitted_at"?: string | null,"text_answer"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "assignment_id"?: string,"attempt"?: number,"auto_score"?: number | null,"feedback"?: string | null,"graded_at"?: string | null,"id"?: string,"is_late"?: boolean,"score"?: number | null,"status"?: Database["public"]['Enums']["submission_status"],"student_id"?: string,"submitted_at"?: string | null,"text_answer"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submissions_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"test_answers": {
                  Row: {
                    "answer": NonNullable<Json>,"attempt_id": string,"is_correct": boolean,"question_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer": NonNullable<Json>,"attempt_id": string,"is_correct": boolean,"question_id": string
                  }
                  Update: {
                    "answer"?: NonNullable<Json>,"attempt_id"?: string,"is_correct"?: boolean,"question_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "test_answers_attempt_id_fkey"
      columns: ["attempt_id"]
isOneToOne: false
      referencedRelation: "test_attempts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "test_answers_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "test_questions"
      referencedColumns: ["id"]
    }
                  ]
                },"test_attempts": {
                  Row: {
                    "auto_level": Database["public"]['Enums']["cefr_level"] | null,"auto_score": number | null,"email": string | null,"final_level": Database["public"]['Enums']["cefr_level"] | null,"full_name": string | null,"id": string,"lead_id": string | null,"locale": Database["public"]['Enums']["app_locale"],"result_sent_at": string | null,"started_at": string,"status": Database["public"]['Enums']["test_attempt_status"],"student_id": string | null,"submitted_at": string | null,"teacher_comment": string | null,"writing_answer": string | null,"writing_prompt": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auto_level"?: Database["public"]['Enums']["cefr_level"] | null,"auto_score"?: number | null,"email"?: string | null,"final_level"?: Database["public"]['Enums']["cefr_level"] | null,"full_name"?: string | null,"id"?: string,"lead_id"?: string | null,"locale": Database["public"]['Enums']["app_locale"],"result_sent_at"?: string | null,"started_at"?: string,"status"?: Database["public"]['Enums']["test_attempt_status"],"student_id"?: string | null,"submitted_at"?: string | null,"teacher_comment"?: string | null,"writing_answer"?: string | null,"writing_prompt"?: string | null
                  }
                  Update: {
                    "auto_level"?: Database["public"]['Enums']["cefr_level"] | null,"auto_score"?: number | null,"email"?: string | null,"final_level"?: Database["public"]['Enums']["cefr_level"] | null,"full_name"?: string | null,"id"?: string,"lead_id"?: string | null,"locale"?: Database["public"]['Enums']["app_locale"],"result_sent_at"?: string | null,"started_at"?: string,"status"?: Database["public"]['Enums']["test_attempt_status"],"student_id"?: string | null,"submitted_at"?: string | null,"teacher_comment"?: string | null,"writing_answer"?: string | null,"writing_prompt"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "test_attempts_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "test_attempts_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"test_questions": {
                  Row: {
                    "correct_answer": NonNullable<Json>,"created_at": string,"id": string,"is_active": boolean,"level": Database["public"]['Enums']["cefr_level"],"media_path": string | null,"options": NonNullable<Json>,"prompt": string,"skill": Database["public"]['Enums']["test_skill"]
                  }
                  ComputedFields: never
                  Insert: {
                    "correct_answer": NonNullable<Json>,"created_at"?: string,"id"?: string,"is_active"?: boolean,"level": Database["public"]['Enums']["cefr_level"],"media_path"?: string | null,"options": NonNullable<Json>,"prompt": string,"skill": Database["public"]['Enums']["test_skill"]
                  }
                  Update: {
                    "correct_answer"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"is_active"?: boolean,"level"?: Database["public"]['Enums']["cefr_level"],"media_path"?: string | null,"options"?: NonNullable<Json>,"prompt"?: string,"skill"?: Database["public"]['Enums']["test_skill"]
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "my_classes": {
                  Row: {
                    "description": string | null,"format": Database["public"]['Enums']["class_format"],"id": string,"level": Database["public"]['Enums']["cefr_level"] | null,"meeting_url": string | null,"name": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"my_homework": {
                  Row: {
                    "allow_files": boolean,"allow_late": boolean,"assignment_id": string,"attempt": number,"class_id": string,"class_name": string,"due_at": string | null,"feedback": string | null,"graded_at": string | null,"id": string,"instructions": string,"is_late": boolean,"max_score": number,"score": number | null,"status": Database["public"]['Enums']["submission_status"],"submitted_at": string | null,"text_answer": string | null,"title": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "assignments_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "my_classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignments"
      referencedColumns: ["id"]
    }
                  ]
                },"my_homework_files": {
                  Row: {
                    "file_name": string,"id": string,"storage_path": string,"submission_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"my_homework_questions": {
                  Row: {
                    "answer": Json | null,"correct_answer": Json | null,"id": string,"is_correct": boolean | null,"options": Json | null,"points": number,"points_awarded": number | null,"position": number,"prompt": string,"submission_id": string,"type": Database["public"]['Enums']["question_type"]
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"my_lessons": {
                  Row: {
                    "attendance": Database["public"]['Enums']["attendance_status"] | null,"class_id": string,"class_name": string,"duration_min": number,"id": string,"starts_at": string,"status": Database["public"]['Enums']["lesson_status"],"student_package_id": string | null,"topic": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "attendance_student_package_id_fkey"
      columns: ["student_package_id"]
isOneToOne: false
      referencedRelation: "my_packages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_student_package_id_fkey"
      columns: ["student_package_id"]
isOneToOne: false
      referencedRelation: "student_packages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lessons_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lessons_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "my_classes"
      referencedColumns: ["id"]
    }
                  ]
                },"my_levels": {
                  Row: {
                    "created_at": string,"level": Database["public"]['Enums']["cefr_level"]
                  }
                  ComputedFields: never
                  Insert: {
                           "created_at"?: string | null,"level"?: Database["public"]['Enums']["cefr_level"] | null
                         }
                        Update: {
                           "created_at"?: string | null,"level"?: Database["public"]['Enums']["cefr_level"] | null
                         }
                        Relationships: [
                    
                  ]
                },"my_packages": {
                  Row: {
                    "created_at": string,"expires_at": string,"id": string,"lessons_total": number,"lessons_used": number,"starts_at": string,"status": Database["public"]['Enums']["package_status"] | null,"title": NonNullable<Json>
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"my_submission_files": {
                  Row: {
                    "attempt": number,"created_at": string,"file_name": string,"id": string,"storage_path": string,"submission_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "submission_files_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "my_homework"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submission_files_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "my_homework_files"
      referencedColumns: ["submission_id"]
    },{
      foreignKeyName: "submission_files_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "my_homework_questions"
      referencedColumns: ["submission_id"]
    },{
      foreignKeyName: "submission_files_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "submissions"
      referencedColumns: ["id"]
    }
                  ]
                },"question_stats": {
                  Row: {
                    "answers": number | null,"correct": number | null,"question_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "test_answers_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "test_questions"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "add_submission_file":
{ Args: { "p_name": string,"p_path": string,"p_submission": string }; Returns: string
                           },
"current_student":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"expire_packages":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"grade_submission":
{ Args: { "p_feedback": string,"p_points": Json,"p_resubmit": boolean,"p_score": number,"p_submission": string }; Returns: undefined
                           },
"is_teacher":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"mark_attendance":
{ Args: { "p_lesson": string,"p_marks": Json,"p_notes": string,"p_topic": string }; Returns: number
                           },
"normal_answer":
{ Args: { "p": string }; Returns: string
                           },
"open_submission":
{ Args: { "p_submission": string }; Returns: {
              "assignment_id": string,
"attempt": number,
"auto_score": number | null,
"feedback": string | null,
"graded_at": string | null,
"id": string,
"is_late": boolean,
"score": number | null,
"status": Database["public"]['Enums']["submission_status"],
"student_id": string,
"submitted_at": string | null,
"text_answer": string | null,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "submissions"
        isOneToOne: true
        isSetofReturn: false
      } },
"remove_submission_file":
{ Args: { "p_file": string }; Returns: string
                           },
"save_homework":
{ Args: { "p_answers": Json,"p_submission": string,"p_text": string }; Returns: undefined
                           },
"submit_homework":
{ Args: { "p_submission": string }; Returns: undefined
                           }
          }
          Enums: {
            "app_locale": "en"|"fa","attendance_status": "present"|"absent"|"excused","cefr_level": "A1"|"A2"|"B1"|"B2"|"C1"|"C2","class_format": "one_to_one"|"group","lead_source": "contact_form"|"level_test","lead_status": "new"|"contacted"|"converted"|"archived","lesson_status": "scheduled"|"done"|"cancelled","package_source": "manual"|"payment","package_status": "active"|"exhausted"|"expired"|"cancelled","question_type": "mcq"|"short_text"|"long_text","submission_status": "assigned"|"in_progress"|"submitted"|"resubmit_requested"|"graded","test_attempt_status": "started"|"submitted"|"reviewed"|"result_sent","test_skill": "grammar"|"vocabulary"|"reading"|"listening","user_role": "teacher"|"student"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "app_locale": ["en", "fa"],"attendance_status": ["present", "absent", "excused"],"cefr_level": ["A1", "A2", "B1", "B2", "C1", "C2"],"class_format": ["one_to_one", "group"],"lead_source": ["contact_form", "level_test"],"lead_status": ["new", "contacted", "converted", "archived"],"lesson_status": ["scheduled", "done", "cancelled"],"package_source": ["manual", "payment"],"package_status": ["active", "exhausted", "expired", "cancelled"],"question_type": ["mcq", "short_text", "long_text"],"submission_status": ["assigned", "in_progress", "submitted", "resubmit_requested", "graded"],"test_attempt_status": ["started", "submitted", "reviewed", "result_sent"],"test_skill": ["grammar", "vocabulary", "reading", "listening"],"user_role": ["teacher", "student"]
          }
        }
} as const
