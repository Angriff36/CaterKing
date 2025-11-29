import { supabase } from '@react-monorepo/supabase';
import { Method, RecipeMethod, RecipeVideoTimestamp } from '@react-monorepo/shared/types';

export interface MethodsLibraryService {
  // Method CRUD operations
  getMethods(companyId: string): Promise<Method[]>;
  getMethod(id: string, companyId: string): Promise<Method | null>;
  createMethod(method: Omit<Method, 'id' | 'createdAt' | 'updatedAt'>, companyId: string): Promise<Method>;
  updateMethod(id: string, updates: Partial<Method>, companyId: string): Promise<Method>;
  deleteMethod(id: string, companyId: string): Promise<void>;
  
  // Video management
  uploadMethodVideo(methodId: string, videoFile: File, companyId: string): Promise<string>;
  generateVideoThumbnail(videoUrl: string): Promise<string>;
  getVideoMetadata(videoUrl: string): Promise<{ duration: number; format: string; fileSize: number }>;
  
  // Method search and filtering
  searchMethods(query: string, companyId: string, filters?: MethodFilters): Promise<Method[]>;
  getMethodsByCategory(category: string, companyId: string): Promise<Method[]>;
  getMethodsByDifficulty(difficulty: string, companyId: string): Promise<Method[]>;
  
  // Recipe-method linking
  linkMethodToRecipe(recipeId: string, methodId: string, stepNumber?: number, isPrimary?: boolean): Promise<RecipeMethod>;
  unlinkMethodFromRecipe(recipeMethodId: string): Promise<void>;
  getMethodsForRecipe(recipeId: string): Promise<RecipeMethod[]>;
  
  // Video timestamp management
  addVideoTimestamp(timestamp: Omit<RecipeVideoTimestamp, 'id' | 'createdAt'>): Promise<RecipeVideoTimestamp>;
  updateVideoTimestamp(id: string, updates: Partial<RecipeVideoTimestamp>): Promise<RecipeVideoTimestamp>;
  deleteVideoTimestamp(id: string): Promise<void>;
  getVideoTimestampsForRecipe(recipeId: string): Promise<RecipeVideoTimestamp[]>;
}

export interface MethodFilters {
  category?: string;
  difficultyLevel?: string;
  tags?: string[];
  hasVideo?: boolean;
  estimatedTimeMin?: number;
  estimatedTimeMax?: number;
}

class MethodsLibraryServiceImpl implements MethodsLibraryService {
  
  async getMethods(companyId: string): Promise<Method[]> {
    const { data, error } = await supabase
      .from('methods')
      .select('*')
      .eq('company_id', companyId)
      .eq('is_active', true)
      .order('name');
    
    if (error) throw error;
    return data || [];
  }

  async getMethod(id: string, companyId: string): Promise<Method | null> {
    const { data, error } = await supabase
      .from('methods')
      .select('*')
      .eq('id', id)
      .eq('company_id', companyId)
      .eq('is_active', true)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }
    return data;
  }

  async createMethod(method: Omit<Method, 'id' | 'createdAt' | 'updatedAt'>, companyId: string): Promise<Method> {
    const methodData = {
      ...method,
      company_id: companyId,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('methods')
      .insert(methodData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async updateMethod(id: string, updates: Partial<Method>, companyId: string): Promise<Method> {
    const updateData = {
      ...updates,
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('methods')
      .update(updateData)
      .eq('id', id)
      .eq('company_id', companyId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async deleteMethod(id: string, companyId: string): Promise<void> {
    // Soft delete by setting is_active to false
    const { error } = await supabase
      .from('methods')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('company_id', companyId);
    
    if (error) throw error;
  }

  async uploadMethodVideo(methodId: string, videoFile: File, companyId: string): Promise<string> {
    // Upload video to Supabase storage
    const fileName = `${companyId}/methods/${methodId}/${Date.now()}_${videoFile.name}`;
    
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('method-videos')
      .upload(fileName, videoFile);
    
    if (uploadError) throw uploadError;
    
    // Get public URL
    const { data: urlData } = supabase.storage
      .from('method-videos')
      .getPublicUrl(fileName);
    
    const videoUrl = urlData.publicUrl;
    
    // Get video metadata
    const metadata = await this.getVideoMetadata(videoUrl);
    
    // Update method with video information
    await this.updateMethod(methodId, {
      videoUrl,
      videoDuration: metadata.duration,
      videoFormat: metadata.format,
      videoFileSize: metadata.fileSize
    }, companyId);
    
    return videoUrl;
  }

  async generateVideoThumbnail(videoUrl: string): Promise<string> {
    // This would typically use a video processing service
    // For now, return a placeholder or use a client-side solution
    return `${videoUrl}?thumbnail=true`;
  }

  async getVideoMetadata(videoUrl: string): Promise<{ duration: number; format: string; fileSize: number }> {
    // This would typically use a video processing service or API
    // For now, return default values
    return {
      duration: 0,
      format: 'mp4',
      fileSize: 0
    };
  }

  async searchMethods(query: string, companyId: string, filters?: MethodFilters): Promise<Method[]> {
    let queryBuilder = supabase
      .from('methods')
      .select('*')
      .eq('company_id', companyId)
      .eq('is_active', true);

    // Text search
    if (query) {
      queryBuilder = queryBuilder.or(`name.ilike.%${query}%,description.ilike.%${query}%`);
    }

    // Apply filters
    if (filters) {
      if (filters.category) {
        queryBuilder = queryBuilder.eq('category', filters.category);
      }
      if (filters.difficultyLevel) {
        queryBuilder = queryBuilder.eq('difficulty_level', filters.difficultyLevel);
      }
      if (filters.hasVideo !== undefined) {
        if (filters.hasVideo) {
          queryBuilder = queryBuilder.not('video_url', 'is', null);
        } else {
          queryBuilder = queryBuilder.is('video_url', null);
        }
      }
      if (filters.estimatedTimeMin) {
        queryBuilder = queryBuilder.gte('estimated_time', filters.estimatedTimeMin);
      }
      if (filters.estimatedTimeMax) {
        queryBuilder = queryBuilder.lte('estimated_time', filters.estimatedTimeMax);
      }
      if (filters.tags && filters.tags.length > 0) {
        queryBuilder = queryBuilder.overlaps('tags', filters.tags);
      }
    }

    const { data, error } = await queryBuilder.order('name');
    
    if (error) throw error;
    return data || [];
  }

  async getMethodsByCategory(category: string, companyId: string): Promise<Method[]> {
    const { data, error } = await supabase
      .from('methods')
      .select('*')
      .eq('company_id', companyId)
      .eq('category', category)
      .eq('is_active', true)
      .order('name');
    
    if (error) throw error;
    return data || [];
  }

  async getMethodsByDifficulty(difficulty: string, companyId: string): Promise<Method[]> {
    const { data, error } = await supabase
      .from('methods')
      .select('*')
      .eq('company_id', companyId)
      .eq('difficulty_level', difficulty)
      .eq('is_active', true)
      .order('name');
    
    if (error) throw error;
    return data || [];
  }

  async linkMethodToRecipe(recipeId: string, methodId: string, stepNumber?: number, isPrimary = false): Promise<RecipeMethod> {
    const linkData = {
      recipe_id: recipeId,
      method_id: methodId,
      step_number: stepNumber,
      is_primary: isPrimary,
      auto_linked: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('recipe_methods')
      .insert(linkData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async unlinkMethodFromRecipe(recipeMethodId: string): Promise<void> {
    const { error } = await supabase
      .from('recipe_methods')
      .delete()
      .eq('id', recipeMethodId);
    
    if (error) throw error;
  }

  async getMethodsForRecipe(recipeId: string): Promise<RecipeMethod[]> {
    const { data, error } = await supabase
      .from('recipe_methods')
      .select(`
        *,
        methods (*)
      `)
      .eq('recipe_id', recipeId)
      .order('step_number');
    
    if (error) throw error;
    return data || [];
  }

  async addVideoTimestamp(timestamp: Omit<RecipeVideoTimestamp, 'id' | 'createdAt'>): Promise<RecipeVideoTimestamp> {
    const timestampData = {
      ...timestamp,
      created_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('recipe_video_timestamps')
      .insert(timestampData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async updateVideoTimestamp(id: string, updates: Partial<RecipeVideoTimestamp>): Promise<RecipeVideoTimestamp> {
    const { data, error } = await supabase
      .from('recipe_video_timestamps')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async deleteVideoTimestamp(id: string): Promise<void> {
    const { error } = await supabase
      .from('recipe_video_timestamps')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  }

  async getVideoTimestampsForRecipe(recipeId: string): Promise<RecipeVideoTimestamp[]> {
    const { data, error } = await supabase
      .from('recipe_video_timestamps')
      .select('*')
      .eq('recipe_id', recipeId)
      .order('step_number', { ascending: true })
      .order('start_time', { ascending: true });
    
    if (error) throw error;
    return data || [];
  }
}

export const methodsLibraryService = new MethodsLibraryServiceImpl();
