export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      accueil_invitations: {
        Row: {
          envoyes: number
          erreurs: number
          id: string
          lancee_le: string
          lancee_par: string | null
          message: string | null
          terminee_le: string | null
        }
        ComputedFields: never
        Insert: {
          envoyes?: number
          erreurs?: number
          id?: string
          lancee_le?: string
          lancee_par?: string | null
          message?: string | null
          terminee_le?: string | null
        }
        Update: {
          envoyes?: number
          erreurs?: number
          id?: string
          lancee_le?: string
          lancee_par?: string | null
          message?: string | null
          terminee_le?: string | null
        }
        Relationships: []
      }
      accueil_jetons: {
        Row: {
          created_at: string
          email: string
          empreinte: string
          usage: string
          utilise_le: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          empreinte: string
          usage: string
          utilise_le?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          empreinte?: string
          usage?: string
          utilise_le?: string | null
        }
        Relationships: []
      }
      adhesion_rattachements: {
        Row: {
          adhesion_id: string
          created_at: string
          created_by: string | null
          email_membre: string
          id: string
        }
        ComputedFields: never
        Insert: {
          adhesion_id: string
          created_at?: string
          created_by?: string | null
          email_membre: string
          id?: string
        }
        Update: {
          adhesion_id?: string
          created_at?: string
          created_by?: string | null
          email_membre?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "adhesion_rattachements_adhesion_id_fkey"
            columns: ["adhesion_id"]
            isOneToOne: false
            referencedRelation: "adhesions"
            referencedColumns: ["id"]
          },
        ]
      }
      adhesions: {
        Row: {
          annee: number | null
          created_at: string
          date_adhesion: string | null
          date_echeance: string | null
          email: string | null
          formule: string | null
          helloasso_order_id: string | null
          id: string
          montant: number | null
          nom: string | null
          prenom: string | null
          raw_payload: Json | null
          statut: string
          telephone: string | null
          type_adhesion: string | null
        }
        ComputedFields: never
        Insert: {
          annee?: number | null
          created_at?: string
          date_adhesion?: string | null
          date_echeance?: string | null
          email?: string | null
          formule?: string | null
          helloasso_order_id?: string | null
          id?: string
          montant?: number | null
          nom?: string | null
          prenom?: string | null
          raw_payload?: Json | null
          statut?: string
          telephone?: string | null
          type_adhesion?: string | null
        }
        Update: {
          annee?: number | null
          created_at?: string
          date_adhesion?: string | null
          date_echeance?: string | null
          email?: string | null
          formule?: string | null
          helloasso_order_id?: string | null
          id?: string
          montant?: number | null
          nom?: string | null
          prenom?: string | null
          raw_payload?: Json | null
          statut?: string
          telephone?: string | null
          type_adhesion?: string | null
        }
        Relationships: []
      }
      avis: {
        Row: {
          commentaire: string
          created_at: string
          email: string
          id: string
          membre: boolean
          motif_signalement: string | null
          nom: string
          note: number
          podcast_id: string
          signale: boolean
          statut: string
        }
        ComputedFields: never
        Insert: {
          commentaire: string
          created_at?: string
          email: string
          id?: string
          membre?: boolean
          motif_signalement?: string | null
          nom: string
          note: number
          podcast_id: string
          signale?: boolean
          statut?: string
        }
        Update: {
          commentaire?: string
          created_at?: string
          email?: string
          id?: string
          membre?: boolean
          motif_signalement?: string | null
          nom?: string
          note?: number
          podcast_id?: string
          signale?: boolean
          statut?: string
        }
        Relationships: [
          {
            foreignKeyName: "avis_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avis_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts_publics"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_requests: {
        Row: {
          created_at: string
          devis_id: string | null
          id: string
          lu_le: string | null
          message: string
          recipient_id: string
          sender_email: string
          sender_name: string
          status: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          devis_id?: string | null
          id?: string
          lu_le?: string | null
          message: string
          recipient_id: string
          sender_email: string
          sender_name: string
          status?: string
          type?: string
        }
        Update: {
          created_at?: string
          devis_id?: string | null
          id?: string
          lu_le?: string | null
          message?: string
          recipient_id?: string
          sender_email?: string
          sender_name?: string
          status?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_requests_devis_id_fkey"
            columns: ["devis_id"]
            isOneToOne: false
            referencedRelation: "demandes_devis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_requests_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_requests_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "podcasts_publics"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          nom: string
          objet: string
          prenom: string
          profil: string
          statut: string
          structure: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          nom: string
          objet: string
          prenom: string
          profil: string
          statut?: string
          structure?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          nom?: string
          objet?: string
          prenom?: string
          profil?: string
          statut?: string
          structure?: string | null
        }
        Relationships: []
      }
      demandes_devis: {
        Row: {
          besoins: string[]
          created_at: string
          departement: string | null
          description: string
          email: string
          format: string | null
          id: string
          nb_studios: number
          nom: string
          periode: string | null
          studio_vise: string | null
        }
        ComputedFields: never
        Insert: {
          besoins?: string[]
          created_at?: string
          departement?: string | null
          description: string
          email: string
          format?: string | null
          id?: string
          nb_studios?: number
          nom: string
          periode?: string | null
          studio_vise?: string | null
        }
        Update: {
          besoins?: string[]
          created_at?: string
          departement?: string | null
          description?: string
          email?: string
          format?: string | null
          id?: string
          nb_studios?: number
          nom?: string
          periode?: string | null
          studio_vise?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "demandes_devis_studio_vise_fkey"
            columns: ["studio_vise"]
            isOneToOne: false
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandes_devis_studio_vise_fkey"
            columns: ["studio_vise"]
            isOneToOne: false
            referencedRelation: "podcasts_publics"
            referencedColumns: ["id"]
          },
        ]
      }
      episodes: {
        Row: {
          audio_url: string
          date_publication: string | null
          duree_secondes: number | null
          guid: string
          id: string
          image_url: string | null
          lien: string | null
          mis_a_jour: string
          podcast_id: string
          resume: string | null
          titre: string
        }
        ComputedFields: never
        Insert: {
          audio_url: string
          date_publication?: string | null
          duree_secondes?: number | null
          guid: string
          id?: string
          image_url?: string | null
          lien?: string | null
          mis_a_jour?: string
          podcast_id: string
          resume?: string | null
          titre: string
        }
        Update: {
          audio_url?: string
          date_publication?: string | null
          duree_secondes?: number | null
          guid?: string
          id?: string
          image_url?: string | null
          lien?: string | null
          mis_a_jour?: string
          podcast_id?: string
          resume?: string | null
          titre?: string
        }
        Relationships: [
          {
            foreignKeyName: "episodes_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "episodes_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts_publics"
            referencedColumns: ["id"]
          },
        ]
      }
      evenement_inscriptions: {
        Row: {
          created_at: string
          email: string
          evenement_id: string
          id: string
          nom: string
          prenom: string
          statut: string
          structure: string | null
          telephone: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          evenement_id: string
          id?: string
          nom: string
          prenom: string
          statut?: string
          structure?: string | null
          telephone?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          evenement_id?: string
          id?: string
          nom?: string
          prenom?: string
          statut?: string
          structure?: string | null
          telephone?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evenement_inscriptions_evenement_id_fkey"
            columns: ["evenement_id"]
            isOneToOne: false
            referencedRelation: "evenements"
            referencedColumns: ["id"]
          },
        ]
      }
      evenements: {
        Row: {
          adresse: string | null
          created_at: string
          date_debut: string
          date_fin: string | null
          description: string | null
          faq: Json | null
          format: string
          id: string
          image_url: string | null
          inscription_activee: boolean
          lien_connexion: string | null
          lien_externe: string | null
          lieu: string | null
          mise_en_avant: boolean
          motif_refus: string | null
          organisateur_exterieur: boolean
          origine: string
          places: number | null
          podcasts_invites: Json | null
          propose_par: string | null
          propose_par_nom: string | null
          publie: boolean
          slug: string | null
          sous_titre: string | null
          statut: string
          structure_id: string | null
          tarif: string | null
          titre: string
          type: string
          updated_at: string
          pds_evenement_champs: {
            adresse: string | null
            created_at: string
            date_debut: string
            date_fin: string | null
            description: string | null
            faq: Json | null
            format: string
            id: string
            image_url: string | null
            inscription_activee: boolean
            lien_connexion: string | null
            lien_externe: string | null
            lieu: string | null
            mise_en_avant: boolean
            motif_refus: string | null
            organisateur_exterieur: boolean
            origine: string
            places: number | null
            podcasts_invites: Json | null
            propose_par: string | null
            propose_par_nom: string | null
            publie: boolean
            slug: string | null
            sous_titre: string | null
            statut: string
            structure_id: string | null
            tarif: string | null
            titre: string
            type: string
            updated_at: string
          } | null
        }
        ComputedFields: "pds_evenement_champs"
        Insert: {
          adresse?: string | null
          created_at?: string
          date_debut: string
          date_fin?: string | null
          description?: string | null
          faq?: Json | null
          format?: string
          id?: string
          image_url?: string | null
          inscription_activee?: boolean
          lien_connexion?: string | null
          lien_externe?: string | null
          lieu?: string | null
          mise_en_avant?: boolean
          motif_refus?: string | null
          organisateur_exterieur?: boolean
          origine?: string
          places?: number | null
          podcasts_invites?: Json | null
          propose_par?: string | null
          propose_par_nom?: string | null
          publie?: boolean
          slug?: string | null
          sous_titre?: string | null
          statut?: string
          structure_id?: string | null
          tarif?: string | null
          titre: string
          type?: string
          updated_at?: string
        }
        Update: {
          adresse?: string | null
          created_at?: string
          date_debut?: string
          date_fin?: string | null
          description?: string | null
          faq?: Json | null
          format?: string
          id?: string
          image_url?: string | null
          inscription_activee?: boolean
          lien_connexion?: string | null
          lien_externe?: string | null
          lieu?: string | null
          mise_en_avant?: boolean
          motif_refus?: string | null
          organisateur_exterieur?: boolean
          origine?: string
          places?: number | null
          podcasts_invites?: Json | null
          propose_par?: string | null
          propose_par_nom?: string | null
          publie?: boolean
          slug?: string | null
          sous_titre?: string | null
          statut?: string
          structure_id?: string | null
          tarif?: string | null
          titre?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evenements_propose_par_fkey"
            columns: ["propose_par"]
            isOneToOne: false
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evenements_propose_par_fkey"
            columns: ["propose_par"]
            isOneToOne: false
            referencedRelation: "podcasts_publics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evenements_structure_id_fkey"
            columns: ["structure_id"]
            isOneToOne: false
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evenements_structure_id_fkey"
            columns: ["structure_id"]
            isOneToOne: false
            referencedRelation: "podcasts_publics"
            referencedColumns: ["id"]
          },
        ]
      }
      evenements_instagram: {
        Row: {
          compte: string
          evenement_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          compte: string
          evenement_id: string
          updated_at?: string
        }
        Update: {
          compte?: string
          evenement_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evenements_instagram_evenement_id_fkey"
            columns: ["evenement_id"]
            isOneToOne: true
            referencedRelation: "evenements"
            referencedColumns: ["id"]
          },
        ]
      }
      evenements_proposeurs: {
        Row: {
          created_at: string
          email: string
          evenement_id: string
          podcast_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          evenement_id: string
          podcast_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          evenement_id?: string
          podcast_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evenements_proposeurs_evenement_id_fkey"
            columns: ["evenement_id"]
            isOneToOne: true
            referencedRelation: "evenements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evenements_proposeurs_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evenements_proposeurs_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts_publics"
            referencedColumns: ["id"]
          },
        ]
      }
      fiches_lieux: {
        Row: {
          acces_transports: string | null
          accessibilite: string | null
          accroche: string | null
          capacite_voix: number | null
          description_longue: string | null
          equipement: NonNullable<Json>
          faq: NonNullable<Json>
          intitule_membres: string
          liens: NonNullable<Json>
          photos: string[]
          podcast_id: string
          podcasts_lies: NonNullable<Json>
          presse: NonNullable<Json>
          propositions: NonNullable<Json>
          services: string[]
          tarif_heure: number | null
          tarif_taxe: string | null
          tarif_unite: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acces_transports?: string | null
          accessibilite?: string | null
          accroche?: string | null
          capacite_voix?: number | null
          description_longue?: string | null
          equipement?: NonNullable<Json>
          faq?: NonNullable<Json>
          intitule_membres?: string
          liens?: NonNullable<Json>
          photos?: string[]
          podcast_id: string
          podcasts_lies?: NonNullable<Json>
          presse?: NonNullable<Json>
          propositions?: NonNullable<Json>
          services?: string[]
          tarif_heure?: number | null
          tarif_taxe?: string | null
          tarif_unite?: string | null
          updated_at?: string
        }
        Update: {
          acces_transports?: string | null
          accessibilite?: string | null
          accroche?: string | null
          capacite_voix?: number | null
          description_longue?: string | null
          equipement?: NonNullable<Json>
          faq?: NonNullable<Json>
          intitule_membres?: string
          liens?: NonNullable<Json>
          photos?: string[]
          podcast_id?: string
          podcasts_lies?: NonNullable<Json>
          presse?: NonNullable<Json>
          propositions?: NonNullable<Json>
          services?: string[]
          tarif_heure?: number | null
          tarif_taxe?: string | null
          tarif_unite?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiches_lieux_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: true
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiches_lieux_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: true
            referencedRelation: "podcasts_publics"
            referencedColumns: ["id"]
          },
        ]
      }
      flux_etat: {
        Row: {
          confirmation: string
          confirme_le: string | null
          confirme_par: string | null
          derniere_lecture: string
          flux_auteur: string | null
          flux_titre: string | null
          flux_url: string | null
          message: string | null
          nb_episodes: number
          podcast_id: string
          source: string | null
          statut: string
        }
        ComputedFields: never
        Insert: {
          confirmation?: string
          confirme_le?: string | null
          confirme_par?: string | null
          derniere_lecture?: string
          flux_auteur?: string | null
          flux_titre?: string | null
          flux_url?: string | null
          message?: string | null
          nb_episodes?: number
          podcast_id: string
          source?: string | null
          statut: string
        }
        Update: {
          confirmation?: string
          confirme_le?: string | null
          confirme_par?: string | null
          derniere_lecture?: string
          flux_auteur?: string | null
          flux_titre?: string | null
          flux_url?: string | null
          message?: string | null
          nb_episodes?: number
          podcast_id?: string
          source?: string | null
          statut?: string
        }
        Relationships: [
          {
            foreignKeyName: "flux_etat_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: true
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "flux_etat_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: true
            referencedRelation: "podcasts_publics"
            referencedColumns: ["id"]
          },
        ]
      }
      images_en_attente: {
        Row: {
          bucket_cible: string
          chemin: string
          created_at: string
          email: string
          id: string
          lot: string
          statut: string
          taille: number
          traite_at: string | null
          type_mime: string
        }
        ComputedFields: never
        Insert: {
          bucket_cible: string
          chemin: string
          created_at?: string
          email: string
          id?: string
          lot: string
          statut?: string
          taille: number
          traite_at?: string | null
          type_mime: string
        }
        Update: {
          bucket_cible?: string
          chemin?: string
          created_at?: string
          email?: string
          id?: string
          lot?: string
          statut?: string
          taille?: number
          traite_at?: string | null
          type_mime?: string
        }
        Relationships: []
      }
      membres_accueil: {
        Row: {
          bienvenue_le: string | null
          bienvenue_motif: string | null
          created_at: string
          departement: string | null
          email: string
          invitation_le: string | null
          relance_le: string | null
          relances_refusees_le: string | null
          updated_at: string
          whatsapp_rejoint_le: string | null
        }
        ComputedFields: never
        Insert: {
          bienvenue_le?: string | null
          bienvenue_motif?: string | null
          created_at?: string
          departement?: string | null
          email: string
          invitation_le?: string | null
          relance_le?: string | null
          relances_refusees_le?: string | null
          updated_at?: string
          whatsapp_rejoint_le?: string | null
        }
        Update: {
          bienvenue_le?: string | null
          bienvenue_motif?: string | null
          created_at?: string
          departement?: string | null
          email?: string
          invitation_le?: string | null
          relance_le?: string | null
          relances_refusees_le?: string | null
          updated_at?: string
          whatsapp_rejoint_le?: string | null
        }
        Relationships: []
      }
      onde_abonnes: {
        Row: {
          confirmation_envoyee_le: string | null
          confirme_le: string | null
          consentement_le: string | null
          consentement_texte: string | null
          created_at: string
          desinscrit_le: string | null
          email: string
          essais: number
          essais_depuis: string
          id: string
          jeton: string
          nom: string | null
          prenom: string | null
          source: string
          statut: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confirmation_envoyee_le?: string | null
          confirme_le?: string | null
          consentement_le?: string | null
          consentement_texte?: string | null
          created_at?: string
          desinscrit_le?: string | null
          email: string
          essais?: number
          essais_depuis?: string
          id?: string
          jeton?: string
          nom?: string | null
          prenom?: string | null
          source?: string
          statut?: string
          updated_at?: string
        }
        Update: {
          confirmation_envoyee_le?: string | null
          confirme_le?: string | null
          consentement_le?: string | null
          consentement_texte?: string | null
          created_at?: string
          desinscrit_le?: string | null
          email?: string
          essais?: number
          essais_depuis?: string
          id?: string
          jeton?: string
          nom?: string | null
          prenom?: string | null
          source?: string
          statut?: string
          updated_at?: string
        }
        Relationships: []
      }
      onde_avis: {
        Row: {
          cree_le: string
          id: string
          numero_id: string
          valeur: string
        }
        ComputedFields: never
        Insert: {
          cree_le?: string
          id?: string
          numero_id: string
          valeur: string
        }
        Update: {
          cree_le?: string
          id?: string
          numero_id?: string
          valeur?: string
        }
        Relationships: [
          {
            foreignKeyName: "onde_avis_numero_id_fkey"
            columns: ["numero_id"]
            isOneToOne: false
            referencedRelation: "onde_numeros"
            referencedColumns: ["id"]
          },
        ]
      }
      onde_depots: {
        Row: {
          accord_publication: boolean
          audio_url: string | null
          consentement_le: string | null
          created_at: string
          droits: boolean
          email: string
          id: string
          lien_ecoute: string | null
          notifie_le: string | null
          numero_id: string | null
          photo_url: string | null
          podcast_id: string | null
          sans_autopromo: boolean
          statut: string
          texte: string
          titre: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accord_publication?: boolean
          audio_url?: string | null
          consentement_le?: string | null
          created_at?: string
          droits?: boolean
          email: string
          id?: string
          lien_ecoute?: string | null
          notifie_le?: string | null
          numero_id?: string | null
          photo_url?: string | null
          podcast_id?: string | null
          sans_autopromo?: boolean
          statut?: string
          texte: string
          titre: string
          type: string
          updated_at?: string
        }
        Update: {
          accord_publication?: boolean
          audio_url?: string | null
          consentement_le?: string | null
          created_at?: string
          droits?: boolean
          email?: string
          id?: string
          lien_ecoute?: string | null
          notifie_le?: string | null
          numero_id?: string | null
          photo_url?: string | null
          podcast_id?: string | null
          sans_autopromo?: boolean
          statut?: string
          texte?: string
          titre?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "onde_depots_numero_id_fkey"
            columns: ["numero_id"]
            isOneToOne: false
            referencedRelation: "onde_numeros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onde_depots_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onde_depots_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts_publics"
            referencedColumns: ["id"]
          },
        ]
      }
      onde_envoi_journal: {
        Row: {
          copie: boolean
          email: string
          envoi_id: string
          envoye_le: string | null
          erreur: string | null
          id: string
          jeton: string | null
          message_id: string | null
          prenom: string | null
          statut: string
          tente_le: string | null
        }
        ComputedFields: never
        Insert: {
          copie?: boolean
          email: string
          envoi_id: string
          envoye_le?: string | null
          erreur?: string | null
          id?: string
          jeton?: string | null
          message_id?: string | null
          prenom?: string | null
          statut?: string
          tente_le?: string | null
        }
        Update: {
          copie?: boolean
          email?: string
          envoi_id?: string
          envoye_le?: string | null
          erreur?: string | null
          id?: string
          jeton?: string | null
          message_id?: string | null
          prenom?: string | null
          statut?: string
          tente_le?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "onde_envoi_journal_envoi_id_fkey"
            columns: ["envoi_id"]
            isOneToOne: false
            referencedRelation: "onde_envois"
            referencedColumns: ["id"]
          },
        ]
      }
      onde_envois: {
        Row: {
          demarre_le: string
          destinataires: number
          id: string
          lance_par: string | null
          message: string | null
          numero_id: string
          objet: string
          statut: string
          termine_le: string | null
        }
        ComputedFields: never
        Insert: {
          demarre_le?: string
          destinataires?: number
          id?: string
          lance_par?: string | null
          message?: string | null
          numero_id: string
          objet: string
          statut?: string
          termine_le?: string | null
        }
        Update: {
          demarre_le?: string
          destinataires?: number
          id?: string
          lance_par?: string | null
          message?: string | null
          numero_id?: string
          objet?: string
          statut?: string
          termine_le?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "onde_envois_numero_id_fkey"
            columns: ["numero_id"]
            isOneToOne: true
            referencedRelation: "onde_numeros"
            referencedColumns: ["id"]
          },
        ]
      }
      onde_numeros: {
        Row: {
          audio_duree: number | null
          audio_url: string | null
          audio_voix: string | null
          auteur_id: string | null
          blocs: NonNullable<Json>
          chapeau: string
          couverture_alt: string | null
          couverture_url: string | null
          created_at: string
          id: string
          modifie_par: string | null
          mois: string
          numero: number
          publie_le: string | null
          slug: string
          statut: string
          titre: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audio_duree?: number | null
          audio_url?: string | null
          audio_voix?: string | null
          auteur_id?: string | null
          blocs?: NonNullable<Json>
          chapeau?: string
          couverture_alt?: string | null
          couverture_url?: string | null
          created_at?: string
          id?: string
          modifie_par?: string | null
          mois: string
          numero: number
          publie_le?: string | null
          slug: string
          statut?: string
          titre?: string
          updated_at?: string
        }
        Update: {
          audio_duree?: number | null
          audio_url?: string | null
          audio_voix?: string | null
          auteur_id?: string | null
          blocs?: NonNullable<Json>
          chapeau?: string
          couverture_alt?: string | null
          couverture_url?: string | null
          created_at?: string
          id?: string
          modifie_par?: string | null
          mois?: string
          numero?: number
          publie_le?: string | null
          slug?: string
          statut?: string
          titre?: string
          updated_at?: string
        }
        Relationships: []
      }
      onde_reglages: {
        Row: {
          id: boolean
          lien_don: string | null
          modifie_par: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          lien_don?: string | null
          modifie_par?: string | null
          updated_at?: string
        }
        Update: {
          id?: boolean
          lien_don?: string | null
          modifie_par?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      partenaires: {
        Row: {
          accroche: string | null
          created_at: string
          description: string | null
          id: string
          logo_url: string | null
          nom: string
          ordre: number
          publie: boolean
          site_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accroche?: string | null
          created_at?: string
          description?: string | null
          id?: string
          logo_url?: string | null
          nom: string
          ordre?: number
          publie?: boolean
          site_url?: string | null
          updated_at?: string
        }
        Update: {
          accroche?: string | null
          created_at?: string
          description?: string | null
          id?: string
          logo_url?: string | null
          nom?: string
          ordre?: number
          publie?: boolean
          site_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      podcasts: {
        Row: {
          apporte_choix: string[]
          apporte_precision: string | null
          besoin: string | null
          besoins_podcast: string[] | null
          bio_750: string | null
          cherche_choix: string[]
          cherche_collaboration: string[] | null
          cherche_precision: string | null
          city_insee_code: string | null
          city_name: string | null
          city_postcode: string | null
          consent_contact: boolean
          consent_mise_en_relation: boolean
          created_at: string
          department_code: string | null
          department_label: string | null
          description: string
          disponibilite: string | null
          email: string
          flux_rss: string | null
          format_collaboration: string | null
          frequence_publication: string | null
          id: string
          lien_ecoute: string
          lien_linkedin: string | null
          lien_principal: string | null
          metier_principal: string | null
          monetise: string | null
          niveau_avancement: string | null
          nom: string | null
          nom_podcast: string
          peut_apporter: string[] | null
          photo_profil_url: string | null
          prenom: string | null
          priorite_actuelle: string | null
          score_dynamique: number
          score_fiche: number
          score_global: number
          score_opportunite: number
          segment_pds: string
          services_3: string[] | null
          slug: string | null
          structure: string | null
          studio_data: Json | null
          telephone: string | null
          thematique: string | null
          type_podcast: string | null
          type_profil: string
          valide: boolean
          vignette_url: string | null
          ville: string | null
          visible_sans_adhesion: boolean
        }
        ComputedFields: never
        Insert: {
          apporte_choix?: string[]
          apporte_precision?: string | null
          besoin?: string | null
          besoins_podcast?: string[] | null
          bio_750?: string | null
          cherche_choix?: string[]
          cherche_collaboration?: string[] | null
          cherche_precision?: string | null
          city_insee_code?: string | null
          city_name?: string | null
          city_postcode?: string | null
          consent_contact?: boolean
          consent_mise_en_relation?: boolean
          created_at?: string
          department_code?: string | null
          department_label?: string | null
          description: string
          disponibilite?: string | null
          email: string
          flux_rss?: string | null
          format_collaboration?: string | null
          frequence_publication?: string | null
          id?: string
          lien_ecoute: string
          lien_linkedin?: string | null
          lien_principal?: string | null
          metier_principal?: string | null
          monetise?: string | null
          niveau_avancement?: string | null
          nom?: string | null
          nom_podcast: string
          peut_apporter?: string[] | null
          photo_profil_url?: string | null
          prenom?: string | null
          priorite_actuelle?: string | null
          score_dynamique?: number
          score_fiche?: number
          score_global?: number
          score_opportunite?: number
          segment_pds?: string
          services_3?: string[] | null
          slug?: string | null
          structure?: string | null
          studio_data?: Json | null
          telephone?: string | null
          thematique?: string | null
          type_podcast?: string | null
          type_profil?: string
          valide?: boolean
          vignette_url?: string | null
          ville?: string | null
          visible_sans_adhesion?: boolean
        }
        Update: {
          apporte_choix?: string[]
          apporte_precision?: string | null
          besoin?: string | null
          besoins_podcast?: string[] | null
          bio_750?: string | null
          cherche_choix?: string[]
          cherche_collaboration?: string[] | null
          cherche_precision?: string | null
          city_insee_code?: string | null
          city_name?: string | null
          city_postcode?: string | null
          consent_contact?: boolean
          consent_mise_en_relation?: boolean
          created_at?: string
          department_code?: string | null
          department_label?: string | null
          description?: string
          disponibilite?: string | null
          email?: string
          flux_rss?: string | null
          format_collaboration?: string | null
          frequence_publication?: string | null
          id?: string
          lien_ecoute?: string
          lien_linkedin?: string | null
          lien_principal?: string | null
          metier_principal?: string | null
          monetise?: string | null
          niveau_avancement?: string | null
          nom?: string | null
          nom_podcast?: string
          peut_apporter?: string[] | null
          photo_profil_url?: string | null
          prenom?: string | null
          priorite_actuelle?: string | null
          score_dynamique?: number
          score_fiche?: number
          score_global?: number
          score_opportunite?: number
          segment_pds?: string
          services_3?: string[] | null
          slug?: string | null
          structure?: string | null
          studio_data?: Json | null
          telephone?: string | null
          thematique?: string | null
          type_podcast?: string | null
          type_profil?: string
          valide?: boolean
          vignette_url?: string | null
          ville?: string | null
          visible_sans_adhesion?: boolean
        }
        Relationships: []
      }
      rappels_adhesion: {
        Row: {
          adhesion_id: string
          envoye_le: string
          envoye_par: string | null
          id: string
          palier: number
        }
        ComputedFields: never
        Insert: {
          adhesion_id: string
          envoye_le?: string
          envoye_par?: string | null
          id?: string
          palier: number
        }
        Update: {
          adhesion_id?: string
          envoye_le?: string
          envoye_par?: string | null
          id?: string
          palier?: number
        }
        Relationships: [
          {
            foreignKeyName: "rappels_adhesion_adhesion_id_fkey"
            columns: ["adhesion_id"]
            isOneToOne: false
            referencedRelation: "adhesions"
            referencedColumns: ["id"]
          },
        ]
      }
      recensement_emails_resultats: {
        Row: {
          consentement: boolean
          created_at: string
          email: string
          id: string
        }
        ComputedFields: never
        Insert: {
          consentement: boolean
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          consentement?: boolean
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      recensement_empreintes: {
        Row: {
          created_at: string
          empreinte: string
          id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empreinte: string
          id?: never
        }
        Update: {
          created_at?: string
          empreinte?: string
          id?: never
        }
        Relationships: []
      }
      recensement_exports: {
        Row: {
          admin_email: string | null
          admin_id: string
          created_at: string
          filtres: NonNullable<Json>
          id: string
          lignes: number
          type: string
        }
        ComputedFields: never
        Insert: {
          admin_email?: string | null
          admin_id: string
          created_at?: string
          filtres?: NonNullable<Json>
          id?: string
          lignes?: number
          type: string
        }
        Update: {
          admin_email?: string | null
          admin_id?: string
          created_at?: string
          filtres?: NonNullable<Json>
          id?: string
          lignes?: number
          type?: string
        }
        Relationships: []
      }
      recensement_reglages: {
        Row: {
          id: boolean
          message_ferme: string
          modifie_par: string | null
          ouvert: boolean
          seuil_compteur: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          message_ferme?: string
          modifie_par?: string | null
          ouvert?: boolean
          seuil_compteur?: number
          updated_at?: string
        }
        Update: {
          id?: boolean
          message_ferme?: string
          modifie_par?: string | null
          ouvert?: boolean
          seuil_compteur?: number
          updated_at?: string
        }
        Relationships: []
      }
      recensement_reponses: {
        Row: {
          activite_principale: string | null
          age: string | null
          aide_aupres: string[]
          aide_publique: string | null
          anciennete: string | null
          besoins: string[]
          cadres: string[]
          clients: string[]
          commentaire: string | null
          created_at: string
          departement: string | null
          diffusion: string | null
          format: string | null
          genre: string | null
          genres: string[]
          heures_mois: string | null
          id: string
          lieu_enregistrement: string | null
          nb_podcasts: string | null
          ogc: string | null
          region: string
          reseau_membre: string | null
          reseau_nom: string | null
          reseau_relais: string
          revenu_montant: string | null
          revenu_part: string | null
          revenus_sources: string[]
          roles: string[]
        }
        ComputedFields: never
        Insert: {
          activite_principale?: string | null
          age?: string | null
          aide_aupres?: string[]
          aide_publique?: string | null
          anciennete?: string | null
          besoins?: string[]
          cadres?: string[]
          clients?: string[]
          commentaire?: string | null
          created_at?: string
          departement?: string | null
          diffusion?: string | null
          format?: string | null
          genre?: string | null
          genres?: string[]
          heures_mois?: string | null
          id?: string
          lieu_enregistrement?: string | null
          nb_podcasts?: string | null
          ogc?: string | null
          region: string
          reseau_membre?: string | null
          reseau_nom?: string | null
          reseau_relais?: string
          revenu_montant?: string | null
          revenu_part?: string | null
          revenus_sources?: string[]
          roles?: string[]
        }
        Update: {
          activite_principale?: string | null
          age?: string | null
          aide_aupres?: string[]
          aide_publique?: string | null
          anciennete?: string | null
          besoins?: string[]
          cadres?: string[]
          clients?: string[]
          commentaire?: string | null
          created_at?: string
          departement?: string | null
          diffusion?: string | null
          format?: string | null
          genre?: string | null
          genres?: string[]
          heures_mois?: string | null
          id?: string
          lieu_enregistrement?: string | null
          nb_podcasts?: string | null
          ogc?: string | null
          region?: string
          reseau_membre?: string | null
          reseau_nom?: string | null
          reseau_relais?: string
          revenu_montant?: string | null
          revenu_part?: string | null
          revenus_sources?: string[]
          roles?: string[]
        }
        Relationships: []
      }
      recensement_reseaux: {
        Row: {
          charte_acceptee_le: string | null
          contact_email: string | null
          contact_nom: string | null
          contact_telephone: string | null
          created_at: string
          id: string
          lien: string | null
          logo: string | null
          nom: string
          portee: string
          regions: string[]
          relation: string
          role: string
          slug: string
          statut: string
          ville: string | null
        }
        ComputedFields: never
        Insert: {
          charte_acceptee_le?: string | null
          contact_email?: string | null
          contact_nom?: string | null
          contact_telephone?: string | null
          created_at?: string
          id?: string
          lien?: string | null
          logo?: string | null
          nom: string
          portee?: string
          regions?: string[]
          relation?: string
          role?: string
          slug: string
          statut?: string
          ville?: string | null
        }
        Update: {
          charte_acceptee_le?: string | null
          contact_email?: string | null
          contact_nom?: string | null
          contact_telephone?: string | null
          created_at?: string
          id?: string
          lien?: string | null
          logo?: string | null
          nom?: string
          portee?: string
          regions?: string[]
          relation?: string
          role?: string
          slug?: string
          statut?: string
          ville?: string | null
        }
        Relationships: []
      }
      recensement_visibles: {
        Row: {
          consentement: boolean
          created_at: string
          email: string
          id: string
          lien_ecoute: string
          nom: string
          nom_podcast: string
          orientation: string
          region: string
          reseau_oriente: string
          statut: string
          telephone: string | null
        }
        ComputedFields: never
        Insert: {
          consentement: boolean
          created_at?: string
          email: string
          id?: string
          lien_ecoute: string
          nom: string
          nom_podcast: string
          orientation?: string
          region: string
          reseau_oriente?: string
          statut?: string
          telephone?: string | null
        }
        Update: {
          consentement?: boolean
          created_at?: string
          email?: string
          id?: string
          lien_ecoute?: string
          nom?: string
          nom_podcast?: string
          orientation?: string
          region?: string
          reseau_oriente?: string
          statut?: string
          telephone?: string | null
        }
        Relationships: []
      }
      relances_profil: {
        Row: {
          email: string
          envoye_le: string
          envoye_par: string | null
          id: string
          manques: string[]
        }
        ComputedFields: never
        Insert: {
          email: string
          envoye_le?: string
          envoye_par?: string | null
          id?: string
          manques?: string[]
        }
        Update: {
          email?: string
          envoye_le?: string
          envoye_par?: string | null
          id?: string
          manques?: string[]
        }
        Relationships: []
      }
      stats_empreintes: {
        Row: {
          empreinte: string
          jour: string
          podcast_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          empreinte: string
          jour: string
          podcast_id: string
          type: string
        }
        Update: {
          empreinte?: string
          jour?: string
          podcast_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "stats_empreintes_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stats_empreintes_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts_publics"
            referencedColumns: ["id"]
          },
        ]
      }
      stats_fiches_jour: {
        Row: {
          ecoutes: number
          jour: string
          podcast_id: string
          vues: number
        }
        ComputedFields: never
        Insert: {
          ecoutes?: number
          jour: string
          podcast_id: string
          vues?: number
        }
        Update: {
          ecoutes?: number
          jour?: string
          podcast_id?: string
          vues?: number
        }
        Relationships: [
          {
            foreignKeyName: "stats_fiches_jour_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stats_fiches_jour_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts_publics"
            referencedColumns: ["id"]
          },
        ]
      }
      stats_pages_jour: {
        Row: {
          jour: string
          page: string
          vues: number
        }
        ComputedFields: never
        Insert: {
          jour: string
          page: string
          vues?: number
        }
        Update: {
          jour?: string
          page?: string
          vues?: number
        }
        Relationships: []
      }
      stats_provenances_jour: {
        Row: {
          jour: string
          provenance: string
          visiteurs: number
        }
        ComputedFields: never
        Insert: {
          jour: string
          provenance: string
          visiteurs?: number
        }
        Update: {
          jour?: string
          provenance?: string
          visiteurs?: number
        }
        Relationships: []
      }
      stats_site_empreintes: {
        Row: {
          actions: number
          empreinte: string
          jour: string
        }
        ComputedFields: never
        Insert: {
          actions?: number
          empreinte: string
          jour: string
        }
        Update: {
          actions?: number
          empreinte?: string
          jour?: string
        }
        Relationships: []
      }
      stats_site_jour: {
        Row: {
          jour: string
          pages_vues: number
          visiteurs: number
        }
        ComputedFields: never
        Insert: {
          jour: string
          pages_vues?: number
          visiteurs?: number
        }
        Update: {
          jour?: string
          pages_vues?: number
          visiteurs?: number
        }
        Relationships: []
      }
      sync_episodes_runs: {
        Row: {
          episodes: number | null
          finished_at: string | null
          id: number
          podcasts: number | null
          started_at: string
        }
        ComputedFields: never
        Insert: {
          episodes?: number | null
          finished_at?: string | null
          id?: never
          podcasts?: number | null
          started_at?: string
        }
        Update: {
          episodes?: number | null
          finished_at?: string | null
          id?: never
          podcasts?: number | null
          started_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verifications_flux: {
        Row: {
          appareil: string
          created_at: string
          id: number
        }
        ComputedFields: never
        Insert: {
          appareil: string
          created_at?: string
          id?: never
        }
        Update: {
          appareil?: string
          created_at?: string
          id?: never
        }
        Relationships: []
      }
      whatsapp_groupes: {
        Row: {
          created_at: string
          departements: string[]
          id: string
          lien: string
          nom: string
          ordre: number
          par_defaut: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          departements?: string[]
          id?: string
          lien: string
          nom: string
          ordre?: number
          par_defaut?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          departements?: string[]
          id?: string
          lien?: string
          nom?: string
          ordre?: number
          par_defaut?: boolean
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      podcasts_publics: {
        Row: {
          apporte_choix: string[] | null
          apporte_precision: string | null
          besoin: string | null
          besoins_podcast: string[] | null
          bio_750: string | null
          cherche_choix: string[] | null
          cherche_collaboration: string[] | null
          cherche_precision: string | null
          city_insee_code: string | null
          city_name: string | null
          city_postcode: string | null
          consent_contact: boolean | null
          consent_mise_en_relation: boolean | null
          created_at: string | null
          department_code: string | null
          department_label: string | null
          description: string | null
          disponibilite: string | null
          email: string | null
          flux_rss: string | null
          format_collaboration: string | null
          frequence_publication: string | null
          id: string | null
          lien_ecoute: string | null
          lien_linkedin: string | null
          lien_principal: string | null
          metier_principal: string | null
          monetise: string | null
          niveau_avancement: string | null
          nom: string | null
          nom_podcast: string | null
          peut_apporter: string[] | null
          photo_profil_url: string | null
          prenom: string | null
          priorite_actuelle: string | null
          score_dynamique: number | null
          score_fiche: number | null
          score_global: number | null
          score_opportunite: number | null
          segment_pds: string | null
          services_3: string[] | null
          slug: string | null
          structure: string | null
          studio_data: Json | null
          telephone: string | null
          thematique: string | null
          type_podcast: string | null
          type_profil: string | null
          valide: boolean | null
          vignette_url: string | null
          ville: string | null
          visible_sans_adhesion: boolean | null
        }
        ComputedFields: never
        Insert: {
          apporte_choix?: string[] | null
          apporte_precision?: string | null
          besoin?: string | null
          besoins_podcast?: string[] | null
          bio_750?: string | null
          cherche_choix?: string[] | null
          cherche_collaboration?: string[] | null
          cherche_precision?: string | null
          city_insee_code?: string | null
          city_name?: string | null
          city_postcode?: string | null
          consent_contact?: boolean | null
          consent_mise_en_relation?: boolean | null
          created_at?: string | null
          department_code?: string | null
          department_label?: string | null
          description?: string | null
          disponibilite?: string | null
          email?: string | null
          flux_rss?: string | null
          format_collaboration?: string | null
          frequence_publication?: string | null
          id?: string | null
          lien_ecoute?: string | null
          lien_linkedin?: string | null
          lien_principal?: string | null
          metier_principal?: string | null
          monetise?: string | null
          niveau_avancement?: string | null
          nom?: string | null
          nom_podcast?: string | null
          peut_apporter?: string[] | null
          photo_profil_url?: string | null
          prenom?: string | null
          priorite_actuelle?: string | null
          score_dynamique?: number | null
          score_fiche?: number | null
          score_global?: number | null
          score_opportunite?: number | null
          segment_pds?: string | null
          services_3?: string[] | null
          slug?: string | null
          structure?: string | null
          studio_data?: Json | null
          telephone?: string | null
          thematique?: string | null
          type_podcast?: string | null
          type_profil?: string | null
          valide?: boolean | null
          vignette_url?: string | null
          ville?: string | null
          visible_sans_adhesion?: boolean | null
        }
        Update: {
          apporte_choix?: string[] | null
          apporte_precision?: string | null
          besoin?: string | null
          besoins_podcast?: string[] | null
          bio_750?: string | null
          cherche_choix?: string[] | null
          cherche_collaboration?: string[] | null
          cherche_precision?: string | null
          city_insee_code?: string | null
          city_name?: string | null
          city_postcode?: string | null
          consent_contact?: boolean | null
          consent_mise_en_relation?: boolean | null
          created_at?: string | null
          department_code?: string | null
          department_label?: string | null
          description?: string | null
          disponibilite?: string | null
          email?: string | null
          flux_rss?: string | null
          format_collaboration?: string | null
          frequence_publication?: string | null
          id?: string | null
          lien_ecoute?: string | null
          lien_linkedin?: string | null
          lien_principal?: string | null
          metier_principal?: string | null
          monetise?: string | null
          niveau_avancement?: string | null
          nom?: string | null
          nom_podcast?: string | null
          peut_apporter?: string[] | null
          photo_profil_url?: string | null
          prenom?: string | null
          priorite_actuelle?: string | null
          score_dynamique?: number | null
          score_fiche?: number | null
          score_global?: number | null
          score_opportunite?: number | null
          segment_pds?: string | null
          services_3?: string[] | null
          slug?: string | null
          structure?: string | null
          studio_data?: Json | null
          telephone?: string | null
          thematique?: string | null
          type_podcast?: string | null
          type_profil?: string | null
          valide?: boolean | null
          vignette_url?: string | null
          ville?: string | null
          visible_sans_adhesion?: boolean | null
        }
        Relationships: []
      }
    }
    Functions: {
      accueil_bienvenue_annuler: {
        Args: { _email: string }
        Returns: undefined
      }
      accueil_bienvenue_reserver: {
        Args: { _email: string; _motif: string }
        Returns: boolean
      }
      accueil_departement_de: { Args: { _email: string }; Returns: string }
      accueil_departement_valide: { Args: { _d: string }; Returns: boolean }
      accueil_groupe_du_departement: {
        Args: { _dep: string }
        Returns: {
          groupe_id: string
          lien: string
          nom: string
        }[]
      }
      accueil_invitation_cibles: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
        }[]
      }
      accueil_jeton_creer: {
        Args: { _email: string; _usage: string }
        Returns: string
      }
      accueil_jeton_utiliser: { Args: { _jeton: string }; Returns: string }
      accueil_marquer: {
        Args: { _email: string; _quoi: string }
        Returns: undefined
      }
      accueil_personne_connue: { Args: { _email: string }; Returns: boolean }
      accueil_relances_dues: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
        }[]
      }
      admin_a_traiter: {
        Args: Record<PropertyKey, never>
        Returns: {
          avis: number
          contacts: number
          fiches: number
          flux: number
          images: number
          messages_membres: number
          paiements: number
          propositions: number
        }[]
      }
      admin_accueil: {
        Args: Record<PropertyKey, never>
        Returns: {
          bienvenue_le: string
          departement: string
          departement_choisi: boolean
          email: string
          etat: string
          groupe_nom: string
          invitation_le: string
          nom: string
          relance_le: string
          relances_refusees_le: string
          whatsapp_rejoint_le: string
        }[]
      }
      admin_accueil_invitation_nombre: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      admin_flux: {
        Args: Record<PropertyKey, never>
        Returns: {
          confirmation: string
          confirme_le: string
          derniere_lecture: string
          flux_auteur: string
          flux_titre: string
          flux_url: string
          lien_ecoute: string
          message: string
          nb_episodes: number
          nom_podcast: string
          podcast_id: string
          porteur: string
          source: string
          statut: string
        }[]
      }
      admin_membres: {
        Args: Record<PropertyKey, never>
        Returns: {
          adhesion_id: string
          annee: number
          date_paiement: string
          email: string
          etat: string
          fiche_validee: boolean
          fiche_visible: boolean
          formule: string
          montant: number
          nb_fiches: number
          nom: string
          sursis: boolean
          type_profil: string
        }[]
      }
      admin_profils_a_completer: {
        Args: Record<PropertyKey, never>
        Returns: {
          derniere_relance: string
          email: string
          fiche_validee: boolean
          nb_relances: number
          nom: string
          podcasts_sans_pochette: string[]
          podcasts_sans_rss: string[]
          sans_collab: boolean
          sans_photo: boolean
          type_profil: string
        }[]
      }
      annee_adhesion: { Args: { _podcast_id: string }; Returns: number }
      annee_couverte: { Args: { _email: string }; Returns: number }
      compter_stat: {
        Args: {
          _email_visiteur?: string
          _empreinte: string
          _podcast_id: string
          _type: string
        }
        Returns: boolean
      }
      compter_visite: {
        Args: { _empreinte: string; _page: string; _provenance: string }
        Returns: boolean
      }
      confirmer_flux: {
        Args: { _decision: string; _podcast_id: string }
        Returns: boolean
      }
      definir_mon_departement: {
        Args: { _departement: string }
        Returns: undefined
      }
      demarrer_sync_episodes: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      effacer_donnees_membre: { Args: { _email: string }; Returns: string[] }
      episodes_visibles: { Args: { _podcast_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      j_ai_rejoint_whatsapp: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      je_viens_deja: { Args: { _evenement_id: string }; Returns: boolean }
      lieu_visible: { Args: { _id: string }; Returns: boolean }
      marquer_demande_lue: { Args: { _id: string }; Returns: boolean }
      membre_a_jour: { Args: { _email: string }; Returns: boolean }
      membre_a_jour_le: {
        Args: { _email: string; _quand: string }
        Returns: boolean
      }
      mes_demandes: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          devis_besoins: string[]
          devis_departement: string
          devis_format: string
          devis_periode: string
          id: string
          lu_le: string
          message: string
          recipient_id: string
          sender_email: string
          sender_name: string
          type: string
        }[]
      }
      mes_depots_onde: {
        Args: Record<PropertyKey, never>
        Returns: {
          audio_url: string
          created_at: string
          id: string
          lien_ecoute: string
          photo_url: string
          publie_mois: string
          publie_slug: string
          statut: string
          texte: string
          titre: string
          type: string
          updated_at: string
        }[]
      }
      mes_evenements: {
        Args: Record<PropertyKey, never>
        Returns: {
          date_debut: string
          id: string
          motif_refus: string
          nb_venues: number
          publie: boolean
          slug: string
          statut: string
          titre: string
        }[]
      }
      mes_flux: {
        Args: Record<PropertyKey, never>
        Returns: {
          confirmation: string
          derniere_lecture: string
          message: string
          nb_episodes: number
          podcast_id: string
          source: string
          statut: string
        }[]
      }
      mes_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          demandes: number
          ecoutes: number
          mois: string
          vues: number
        }[]
      }
      mes_venues: {
        Args: { _evenement_id: string }
        Returns: {
          created_at: string
          email: string
          nom: string
          prenom: string
        }[]
      }
      mon_abonnement_onde: { Args: Record<PropertyKey, never>; Returns: Json }
      mon_accueil: {
        Args: Record<PropertyKey, never>
        Returns: {
          departement: string
          groupe_lien: string
          groupe_nom: string
          whatsapp_rejoint_le: string
        }[]
      }
      mon_adhesion: {
        Args: Record<PropertyKey, never>
        Returns: {
          annee: number
          annee_renouvellement: number
          date_adhesion: string
          etat: string
          formule: string
          montant: number
          statut: string
          type_adhesion: string
        }[]
      }
      mon_depot_onde: { Args: { _id: string }; Returns: boolean }
      mon_evenement: { Args: { _id: string }; Returns: boolean }
      mon_lieu: { Args: { _id: string }; Returns: boolean }
      nb_venues: { Args: { _evenement_id: string }; Returns: number }
      onde_abonnes_bilan: { Args: Record<PropertyKey, never>; Returns: Json }
      onde_abonnes_liste: {
        Args: Record<PropertyKey, never>
        Returns: {
          adherent: boolean
          confirme_le: string
          consentement_le: string
          consentement_texte: string
          created_at: string
          desinscrit_le: string
          email: string
          id: string
          nom: string
          prenom: string
          source: string
          statut: string
        }[]
      }
      onde_agenda_basculer: {
        Args: { _ajouter: boolean; _evenement_id: string }
        Returns: Json
      }
      onde_agenda_etat: { Args: Record<PropertyKey, never>; Returns: Json }
      onde_avis_bilan: { Args: { _numero: string }; Returns: Json }
      onde_avis_voter: {
        Args: { _numero: string; _valeur: string }
        Returns: Json
      }
      onde_bloc_depot: {
        Args: { b: Json; n: number; publier: boolean }
        Returns: Json
      }
      onde_bloc_propre: {
        Args: { b: Json; n: number; publier: boolean }
        Returns: Json
      }
      onde_cartes_membres: {
        Args: { _ids: string[] }
        Returns: {
          id: string
          nom: string
          nom_podcast: string
          photo_url: string
          prenom: string
          slug: string
          type_profil: string
          ville: string
        }[]
      }
      onde_confirmation_a_envoyer: {
        Args: { _email: string }
        Returns: {
          jeton: string
          prenom: string
        }[]
      }
      onde_confirmer: { Args: { _jeton: string }; Returns: string }
      onde_credits_depots: {
        Args: { _numero_id: string }
        Returns: {
          depot_id: string
          fiche_id: string
          nom: string
          nom_podcast: string
          prenom: string
          slug: string
          type: string
          type_profil: string
        }[]
      }
      onde_depot_notifie: { Args: { _id: string }; Returns: undefined }
      onde_depot_publie: {
        Args: { _id: string }
        Returns: {
          mois: string
          numero_id: string
          slug: string
        }[]
      }
      onde_depot_statut: {
        Args: { _id: string; _statut: string }
        Returns: undefined
      }
      onde_depots_a_notifier: {
        Args: { _numero_id: string }
        Returns: {
          email: string
          id: string
          titre: string
          type: string
        }[]
      }
      onde_depots_ce_mois: { Args: Record<PropertyKey, never>; Returns: number }
      onde_depots_equipe: {
        Args: Record<PropertyKey, never>
        Returns: {
          audio_url: string
          created_at: string
          fiche_id: string
          fiche_nom_podcast: string
          fiche_slug: string
          fiche_type: string
          fiche_visible: boolean
          id: string
          lien_ecoute: string
          nom: string
          numero: number
          numero_id: string
          numero_mois: string
          numero_statut: string
          photo_url: string
          prenom: string
          publie: boolean
          statut: string
          texte: string
          titre: string
          type: string
          updated_at: string
        }[]
      }
      onde_desinscrire: { Args: { _jeton: string }; Returns: string }
      onde_destinataires: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          origine: string
          prenom: string
        }[]
      }
      onde_destinataires_nombre: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      onde_donner_editeur: { Args: { _email: string }; Returns: string }
      onde_editeurs: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          nom: string
          user_id: string
        }[]
      }
      onde_envoi_bilan: {
        Args: { _details: boolean; _numero_id: string }
        Returns: Json
      }
      onde_envoi_conclure: {
        Args: { _envoi_id: string; _message: string }
        Returns: string
      }
      onde_envoi_demarrer: {
        Args: {
          _attendu: number
          _copie: string
          _lance_par: string
          _numero_id: string
          _objet: string
        }
        Returns: string
      }
      onde_envoi_marquer: {
        Args: {
          _erreur: string
          _ids: string[]
          _message_ids: string[]
          _statut: string
        }
        Returns: undefined
      }
      onde_envoi_reserver: {
        Args: { _envoi_id: string; _n: number }
        Returns: {
          copie: boolean
          email: string
          id: string
          jeton: string
          prenom: string
        }[]
      }
      onde_envois_resume: {
        Args: Record<PropertyKey, never>
        Returns: {
          demarre_le: string
          numero_id: string
          statut: string
          termine_le: string
        }[]
      }
      onde_etiquette_depot: { Args: { _type: string }; Returns: string }
      onde_fichier: {
        Args: { label: string; required?: boolean; v: string }
        Returns: string
      }
      onde_inscrire: {
        Args: {
          _consentement: boolean
          _email: string
          _nom?: string
          _prenom: string
          _source: string
        }
        Returns: string
      }
      onde_lien: {
        Args: { label: string; required?: boolean; v: string }
        Returns: string
      }
      onde_lien_don: { Args: Record<PropertyKey, never>; Returns: string }
      onde_lien_https: {
        Args: { label: string; required?: boolean; v: string }
        Returns: string
      }
      onde_me_reabonner: { Args: Record<PropertyKey, never>; Returns: string }
      onde_membres_calcul: {
        Args: { _mois: string; _numero_id: string }
        Returns: {
          complet: boolean
          deja: boolean
          du_mois: boolean
          email: string
          nom: string
          podcast_id: string
        }[]
      }
      onde_noms: {
        Args: { _ids: string[] }
        Returns: {
          id: string
          nom: string
        }[]
      }
      onde_nouveaux_membres: {
        Args: { _bloc_id: string; _numero_id: string }
        Returns: {
          id: string
          nom: string
          nom_podcast: string
          photo_url: string
          prenom: string
          slug: string
          type_profil: string
          ville: string
        }[]
      }
      onde_nouveaux_membres_bilan: {
        Args: { _bloc_id: string; _mois: string; _numero_id: string }
        Returns: Json
      }
      onde_regler_lien_don: { Args: { _lien: string }; Returns: string }
      onde_reinscrire: { Args: { _jeton: string }; Returns: string }
      onde_retirer_editeur: { Args: { _user_id: string }; Returns: boolean }
      onde_supprimer_abonne: { Args: { _id: string }; Returns: boolean }
      onde_texte_consentement: { Args: { _source: string }; Returns: string }
      onde_texte_riche: {
        Args: { label: string; maxlen: number; required?: boolean; v: string }
        Returns: string
      }
      onde_txt: {
        Args: { label: string; maxlen: number; required?: boolean; v: string }
        Returns: string
      }
      onde_utiliser_depot: {
        Args: { _depot_id: string; _numero_id: string }
        Returns: string
      }
      pds_collab_codes: { Args: Record<PropertyKey, never>; Returns: string[] }
      pds_collab_depuis_texte: { Args: { t: string }; Returns: string[] }
      pds_email: { Args: { required?: boolean; v: string }; Returns: string }
      pds_evenement_champs: {
        Args: {
          new: Omit<
            Database["public"]["Tables"]["evenements"]["Row"],
            Database["public"]["Tables"]["evenements"]["ComputedFields"]
          >
        }
        Returns: {
          adresse: string | null
          created_at: string
          date_debut: string
          date_fin: string | null
          description: string | null
          faq: Json | null
          format: string
          id: string
          image_url: string | null
          inscription_activee: boolean
          lien_connexion: string | null
          lien_externe: string | null
          lieu: string | null
          mise_en_avant: boolean
          motif_refus: string | null
          organisateur_exterieur: boolean
          origine: string
          places: number | null
          podcasts_invites: Json | null
          propose_par: string | null
          propose_par_nom: string | null
          publie: boolean
          slug: string | null
          sous_titre: string | null
          statut: string
          structure_id: string | null
          tarif: string | null
          titre: string
          type: string
          updated_at: string
        }
        SetofOptions: {
          from: "evenements"
          to: "evenements"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      pds_jsonb_txt: {
        Args: { label: string; maxlen: number; v: Json }
        Returns: string
      }
      pds_services_studio: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      pds_tel: { Args: { v: string }; Returns: string }
      pds_trop_d_envois: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      pds_txt: {
        Args: { label: string; maxlen: number; required?: boolean; v: string }
        Returns: string
      }
      pds_url: {
        Args: { label: string; maxlen?: number; v: string }
        Returns: string
      }
      peut_deposer_onde: { Args: Record<PropertyKey, never>; Returns: boolean }
      peut_editer_onde: { Args: Record<PropertyKey, never>; Returns: boolean }
      peut_proposer_evenement: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      podcast_visible: { Args: { _id: string }; Returns: boolean }
      rapport_semaine: { Args: { _debut: string }; Returns: Json }
      recensement_admin_bilan: {
        Args: { _region?: string; _reseau?: string }
        Returns: Json
      }
      recensement_admin_export: {
        Args: { _regions?: string[]; _reseau?: string; _type: string }
        Returns: Json
      }
      recensement_admin_fiche: {
        Args: {
          _id: string
          _orientation: string
          _reseau: string
          _statut: string
        }
        Returns: undefined
      }
      recensement_admin_reglages: {
        Args: {
          _lien_outremer: string
          _message: string
          _ouvert: boolean
          _seuil: number
        }
        Returns: undefined
      }
      recensement_admin_reseau: {
        Args: { _d: Json; _id: string }
        Returns: string
      }
      recensement_compteurs: { Args: Record<PropertyKey, never>; Returns: Json }
      recensement_departement_valide: {
        Args: { _departement: string; _region: string }
        Returns: boolean
      }
      recensement_etat: { Args: Record<PropertyKey, never>; Returns: Json }
      recensement_exiger_admin: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      recensement_inscrire_resultats: {
        Args: { _consentement: boolean; _email: string }
        Returns: undefined
      }
      recensement_lien_ok: { Args: { _l: string }; Returns: boolean }
      recensement_limite: { Args: { _empreinte: string }; Returns: boolean }
      recensement_liste: { Args: { _j: Json }; Returns: string[] }
      recensement_regions: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      recensement_rendre_visible: { Args: { _d: Json }; Returns: Json }
      recensement_repondre: {
        Args: { _d: Json; _relais: string }
        Returns: undefined
      }
      recensement_reseaux_publics: {
        Args: Record<PropertyKey, never>
        Returns: {
          lien: string
          logo: string
          nom: string
          portee: string
          regions: string[]
          role: string
          ville: string
        }[]
      }
      recensement_signaler_reseau: { Args: { _d: Json }; Returns: undefined }
      recensement_texte: { Args: { _max: number; _t: string }; Returns: string }
      recensement_visibles_publics: {
        Args: Record<PropertyKey, never>
        Returns: {
          lien_ecoute: string
          nom_podcast: string
          region: string
        }[]
      }
      sursis_adhesion: {
        Args: { _actif: boolean; _email: string }
        Returns: number
      }
      unaccent: { Args: { "": string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user" | "editeur"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user", "editeur"],
    },
  },
} as const
