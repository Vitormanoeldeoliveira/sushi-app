export interface Address {
  id?: string;
  cep: string;
  city: string;
  neighborhood: string;
  number: string;
  state: string;
  street: string;
  uuid_user: string;
}

export const emptyAddressForm = (): Omit<Address, "id" | "uuid_user"> => ({
  cep: "",
  city: "",
  neighborhood: "",
  number: "",
  state: "",
  street: "",
});
