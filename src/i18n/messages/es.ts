/**
 * Catálogo central de mensajes en español (único locale visible en la iteración 1).
 * Todos los textos visibles de la aplicación viven aquí.
 */
export const es = {
  common: {
    appName: "CRM B2B",
    emptyValue: "—",
    resultsCount: "Resultados: {total}",
    unexpectedError: "No se pudo completar la operación. Inténtalo de nuevo.",
    nav: {
      ariaLabel: "Navegación principal",
      companies: "Empresas",
      contacts: "Contactos",
    },
    actions: {
      save: "Guardar",
      saving: "Guardando…",
      cancel: "Cancelar",
      edit: "Editar",
      delete: "Eliminar",
      deleting: "Eliminando…",
      search: "Buscar",
      clear: "Limpiar",
      createCompany: "Nueva empresa",
      createContact: "Nuevo contacto",
      previous: "Anterior",
      next: "Siguiente",
      view: "Ver detalle",
    },
    fields: {
      name: "Nombre",
      domain: "Dominio",
      notes: "Notas",
      email: "Email",
      phone: "Teléfono",
      jobTitle: "Cargo",
      company: "Empresa",
      createdAt: "Creado",
      updatedAt: "Actualizado",
    },
    placeholders: {
      companyName: "Ej. Acme S.L.",
      companyDomain: "Ej. acme.com",
      companyNotes: "Notas internas sobre la empresa",
      contactName: "Ej. Ana Pérez",
      contactEmail: "Ej. ana@ejemplo.com",
      contactPhone: "Ej. (55) 1234-5678",
      contactJobTitle: "Ej. Directora de compras",
      contactNotes: "Notas internas sobre el contacto",
      searchCompanies: "Buscar por nombre o dominio",
      searchContacts: "Buscar por nombre, email, teléfono, cargo o empresa",
    },
    search: {
      clearAria: "Limpiar búsqueda",
    },
    pagination: {
      ariaLabel: "Paginación",
      pageInfo: "Página {page} de {totalPages}",
      previousAria: "Página anterior",
      nextAria: "Página siguiente",
    },
    notFound: {
      title: "Página no encontrada",
      description: "La página que buscas no existe.",
      backToCompanies: "Volver a empresas",
    },
  },
  companies: {
    list: {
      title: "Empresas",
      description: "Directorio de empresas activas.",
      searchLabel: "Buscar empresas",
      empty: "Aún no hay empresas",
      emptyDescription:
        "Crea tu primera empresa para empezar a organizar tus contactos.",
      noResults: "No se encontraron empresas",
      noResultsDescription: "Prueba con otro nombre o dominio.",
      columnName: "Empresa",
      columnDomain: "Dominio",
      columnActions: "Acciones",
      viewAria: "Ver detalle de {name}",
      editAria: "Editar {name}",
    },
    detail: {
      title: "Detalle de empresa",
      backToList: "Volver a empresas",
      contactsTitle: "Contactos",
      contactsEmpty: "Esta empresa no tiene contactos activos.",
      addContact: "Añadir contacto",
      notesEmpty: "Sin notas",
    },
    form: {
      createTitle: "Nueva empresa",
      editTitle: "Editar empresa",
      description:
        "Completa los datos de la empresa. Los campos con asterisco son obligatorios.",
      submitCreate: "Crear empresa",
      submitEdit: "Guardar cambios",
    },
    delete: {
      button: "Eliminar empresa",
      title: "Eliminar empresa",
      withoutContacts: "Se eliminará {name}. Esta acción no se puede deshacer.",
      withContacts: {
        one: "Se eliminará {name}. {count} contacto quedará sin empresa.",
        other: "Se eliminará {name}. {count} contactos quedarán sin empresa.",
      },
      confirm: "Sí, eliminar empresa",
      cancel: "Cancelar",
    },
    notFound: {
      title: "Empresa no encontrada",
      description: "La empresa que buscas no existe o fue eliminada.",
      back: "Volver a empresas",
    },
  },
  contacts: {
    list: {
      title: "Contactos",
      description: "Directorio de contactos activos.",
      searchLabel: "Buscar contactos",
      empty: "Aún no hay contactos",
      emptyDescription:
        "Crea tu primer contacto para empezar a construir tu red de ventas.",
      noResults: "No se encontraron contactos",
      noResultsDescription:
        "Prueba con otro nombre, email, teléfono, cargo o empresa.",
      columnName: "Contacto",
      columnEmail: "Email",
      columnPhone: "Teléfono",
      columnCompany: "Empresa",
      columnActions: "Acciones",
      viewAria: "Ver detalle de {name}",
      editAria: "Editar {name}",
    },
    detail: {
      title: "Detalle de contacto",
      backToList: "Volver a contactos",
      notesEmpty: "Sin notas",
    },
    form: {
      createTitle: "Nuevo contacto",
      editTitle: "Editar contacto",
      description:
        "Completa los datos del contacto. Los campos con asterisco son obligatorios.",
      submitCreate: "Crear contacto",
      submitEdit: "Guardar cambios",
      companyPlaceholder: "Sin empresa",
    },
    delete: {
      button: "Eliminar contacto",
      title: "Eliminar contacto",
      confirmText: "Se eliminará {name}. Esta acción no se puede deshacer.",
      confirm: "Sí, eliminar contacto",
      cancel: "Cancelar",
    },
    notFound: {
      title: "Contacto no encontrado",
      description: "El contacto que buscas no existe o fue eliminado.",
      back: "Volver a contactos",
    },
  },
  errors: {
    "companies.name.required": "El nombre es obligatorio",
    "companies.name.tooLong": "El nombre no puede superar los 100 caracteres",
    "companies.name.duplicate": "Ya existe una empresa con ese nombre",
    "companies.domain.invalid": "El dominio no es válido",
    "companies.domain.duplicate": "Ya existe una empresa con ese dominio",
    "companies.notes.tooLong":
      "Las notas no pueden superar los 2000 caracteres",
    "companies.notFound": "Empresa no encontrada",
    "contacts.name.required": "El nombre es obligatorio",
    "contacts.name.tooLong": "El nombre no puede superar los 100 caracteres",
    "contacts.email.required": "El email es obligatorio",
    "contacts.email.tooLong":
      "El email no puede superar los 254 caracteres",
    "contacts.email.invalid": "El email no es válido",
    "contacts.email.duplicate": "Ya existe un contacto con ese email",
    "contacts.phone.tooLong":
      "El teléfono no puede superar los 30 caracteres",
    "contacts.phone.invalidChars":
      "El teléfono solo puede contener números, espacios, guiones y paréntesis",
    "contacts.phone.invalidDigits":
      "El teléfono debe contener entre 5 y 15 dígitos",
    "contacts.jobTitle.tooLong":
      "El cargo no puede superar los 100 caracteres",
    "contacts.notes.tooLong":
      "Las notas no pueden superar los 2000 caracteres",
    "contacts.company.notFound": "La empresa seleccionada no existe",
    "contacts.notFound": "Contacto no encontrado",
  },
} as const;
